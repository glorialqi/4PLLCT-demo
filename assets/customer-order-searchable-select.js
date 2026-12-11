(function () {
  'use strict';

  document.querySelectorAll('[data-order-company-options]').forEach((select) => {
    (window.DemandData?.companyOptions || []).forEach((name) => select.add(new Option(name, name)));
  });

  const picker = document.createElement('div');
  picker.className = 'order-option-picker';
  picker.id = 'orderOptionPicker';
  picker.setAttribute('popover', 'auto');
  picker.setAttribute('role', 'dialog');
  picker.innerHTML = '<input class="control" type="search" placeholder="输入关键词搜索" autocomplete="off"><div class="order-option-list"></div>';
  document.body.append(picker);
  const search = picker.querySelector('input');
  const results = picker.querySelector('.order-option-list');
  let select;

  function renderOptions() {
    const query = search.value.trim().toLowerCase();
    const options = Array.from(select.options).filter((option) => !option.disabled &&
      (option.value ? option.text.toLowerCase().includes(query) : !query && Boolean(select.value)));
    results.replaceChildren();
    if (!options.length) {
      const message = document.createElement('p');
      message.setAttribute('role', 'status');
      message.textContent = '暂无匹配选项';
      results.append(message);
    }
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.value ? option.text : '清空选择';
      button.toggleAttribute('data-current', option.selected);
      button.addEventListener('click', () => {
        if (select.disabled || !select.isConnected) return picker.hidePopover();
        const changed = select.value !== option.value;
        select.value = option.value;
        picker.hidePopover();
        select.focus();
        if (changed) select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      results.append(button);
    }
  }

  function openPicker(control) {
    if (picker.matches(':popover-open')) {
      picker.hidePopover();
      select.setAttribute('aria-expanded', 'false');
    }
    select = control;
    select.setAttribute('aria-controls', picker.id);
    select.setAttribute('aria-haspopup', 'dialog');
    select.setAttribute('aria-expanded', 'true');
    const label = select.getAttribute('aria-label');
    picker.setAttribute('aria-label', '选择' + label);
    search.setAttribute('aria-label', '搜索' + label);
    search.value = '';
    renderOptions();
    const rect = select.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 224), window.innerWidth - 16);
    picker.style.width = width + 'px';
    picker.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + 'px';
    picker.style.top = (rect.bottom + 4) + 'px';
    picker.showPopover();
    if (picker.getBoundingClientRect().bottom > window.innerHeight - 8) {
      picker.style.top = Math.max(8, rect.top - picker.offsetHeight - 4) + 'px';
    }
    search.focus();
  }

  document.addEventListener('mousedown', (event) => {
    const control = event.target.closest('select[data-order-searchable]:enabled');
    if (event.button !== 0 || !control || !picker.showPopover) return;
    event.preventDefault();
  });
  document.addEventListener('click', (event) => {
    const control = event.target.closest('select[data-order-searchable]:enabled');
    if (!control || !picker.showPopover) return;
    control.focus();
    openPicker(control);
  });
  document.addEventListener('keydown', (event) => {
    const control = event.target.closest('select[data-order-searchable]:enabled');
    if (!control || !['Enter', ' ', 'ArrowDown'].includes(event.key) || !picker.showPopover) return;
    event.preventDefault();
    openPicker(control);
  });
  search.addEventListener('input', renderOptions);
  picker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      picker.hidePopover();
      select.focus();
      return;
    }
    const options = Array.from(results.querySelectorAll('button'));
    if (event.key === 'Enter' && event.target === search) {
      options[0]?.click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const index = options.indexOf(event.target);
      const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
      (next < 0 ? search : options[Math.min(next, options.length - 1)])?.focus();
    }
  });
  picker.addEventListener('toggle', () => {
    if (!picker.matches(':popover-open')) select?.setAttribute('aria-expanded', 'false');
  });
  window.addEventListener('resize', () => {
    if (picker.matches(':popover-open')) picker.hidePopover();
  });
})();
