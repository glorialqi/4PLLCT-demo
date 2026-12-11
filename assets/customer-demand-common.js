(function () {
  'use strict';

  const embedded = window.self !== window.top || new URLSearchParams(window.location.search).get('embed') === '1';
  if (embedded) document.documentElement.classList.add('demand-embedded');

  let toastTimer = null;

  function showToast(message, tone) {
    const toast = document.getElementById('demandToast');
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.toggle('is-error', tone === 'error');
    toast.classList.toggle('is-success', tone === 'success');
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function delay(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    window.requestAnimationFrame(() => {
      const autofocus = dialog.querySelector('[autofocus]') || dialog.querySelector('input, select, textarea, button');
      if (autofocus) autofocus.focus();
    });
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  function receiveCompanyField(value) {
    return '<div class="demand-dialog-field field" data-receive-company>' +
      '<label for="receiveOurCompany">我方公司</label>' +
      '<div class="demand-company-control">' +
        '<input id="receiveOurCompany" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="receiveCompanyOptions" autocomplete="off" placeholder="请选择或搜索公司" value="' + escapeHtml(value || '') + '">' +
        '<button type="button" class="demand-company-toggle" aria-label="展开我方公司选项" aria-controls="receiveCompanyOptions" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button>' +
      '</div>' +
      '<div class="demand-company-dropdown" hidden><div id="receiveCompanyOptions" role="listbox" aria-label="我方公司选项"></div><div class="demand-company-empty" role="status" hidden>暂无匹配公司</div></div>' +
      '<input name="ourCompany" type="hidden" value="' + escapeHtml(value || '') + '">' +
    '</div>';
  }

  function bindReceiveCompany(form) {
    const field = form.querySelector('[data-receive-company]');
    const input = field.querySelector('[role="combobox"]');
    const toggle = field.querySelector('.demand-company-toggle');
    const dropdown = field.querySelector('.demand-company-dropdown');
    const list = field.querySelector('[role="listbox"]');
    const empty = field.querySelector('.demand-company-empty');
    const selection = form.elements.ourCompany;
    const companies = [...new Set([...window.DemandData.companyOptions, selection.value].filter(Boolean))];
    let results = [];
    let activeIndex = -1;

    function highlight(index) {
      activeIndex = index;
      Array.from(list.children).forEach((option, optionIndex) => {
        option.classList.toggle('is-active', optionIndex === index);
      });
      if (index < 0) input.removeAttribute('aria-activedescendant');
      else {
        input.setAttribute('aria-activedescendant', list.children[index].id);
        list.children[index].scrollIntoView({ block: 'nearest' });
      }
    }

    function showOptions(query) {
      const keyword = query.trim().toLocaleLowerCase();
      results = companies.filter((company) => company.toLocaleLowerCase().includes(keyword));
      list.replaceChildren(...results.map((company, index) => {
        const option = document.createElement('div');
        option.id = 'receiveCompanyOption' + index;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(company === selection.value));
        option.textContent = company;
        return option;
      }));
      empty.hidden = results.length > 0;
      dropdown.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      highlight(-1);
      dropdown.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    function closeOptions() {
      input.value = selection.value;
      dropdown.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function selectCompany(company) {
      selection.value = company;
      closeOptions();
      input.focus();
    }

    function openAll() {
      input.focus();
      input.select();
      showOptions('');
    }

    input.addEventListener('click', () => { if (dropdown.hidden) openAll(); });
    toggle.addEventListener('mousedown', (event) => event.preventDefault());
    toggle.addEventListener('click', () => { if (dropdown.hidden) openAll(); else closeOptions(); });
    input.addEventListener('input', () => showOptions(input.value));
    input.addEventListener('focus', () => input.select());
    input.addEventListener('blur', closeOptions);
    list.addEventListener('mousedown', (event) => event.preventDefault());
    list.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (option) selectCompany(option.textContent);
    });
    input.addEventListener('keydown', (event) => {
      if (event.isComposing) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (dropdown.hidden) showOptions('');
        if (!results.length) return;
        const next = event.key === 'ArrowDown'
          ? Math.min(activeIndex + 1, results.length - 1)
          : (activeIndex < 0 ? results.length - 1 : Math.max(activeIndex - 1, 0));
        highlight(next);
      } else if (event.key === 'Enter' && !dropdown.hidden) {
        event.preventDefault();
        const match = results[activeIndex] || results.find((company) => company === input.value.trim()) || (results.length === 1 ? results[0] : '');
        if (match) selectCompany(match);
      } else if (event.key === 'Escape' && !dropdown.hidden) {
        event.preventDefault();
        event.stopPropagation();
        closeOptions();
      }
    });
  }

  function receiveOrganization(form, receivedAt) {
    const value = (name) => form.elements[name].value;
    return {
      ourCompany: value('ourCompany'),
      receiveOrg: {
        salesperson: value('salesperson'),
        department: value('department'),
        businessUnit: value('businessUnit'),
        accountingGroup: value('accountingGroup'),
        salesmanCompany: value('salesmanCompany')
      },
      receiver: value('salesperson'),
      receivedAt
    };
  }

  function notifyParent(page, view) {
    if (!embedded || !window.parent || window.parent === window) return;
    window.parent.postMessage({ type: 'ct-page-ready', page, view }, '*');
  }

  const statusTone = {
    pending: 'pending',
    received: 'done',
    rejected: 'rejected',
    closed: 'closed',
    current: 'done',
    generated: 'done',
    partial: 'pending',
    over: 'exception'
  };

  function statusTag(label, tone, extraClass) {
    return '<span class="status ' + escapeHtml(tone || statusTone[tone] || 'closed') +
      ' ' + escapeHtml(extraClass || '') + '">' + escapeHtml(label) + '</span>';
  }

  function openOrderProductDialog(row, onConfirm) {
    if (!row || row.status !== 'received' || !row.lineItems.length) {
      showToast('当前租船订舱单没有可发起订单的商品', 'error');
      return;
    }
    const dialog = document.getElementById('orderProductDialog');
    const rows = row.lineItems.map((line) => {
      const required = Number(line.qty || 0);
      const arranged = Number(line.generatedQty || 0);
      const remaining = Math.max(required - arranged, 0);
      const quantity = (value) => escapeHtml(value) + ' ' + escapeHtml(line.unit || '');
      return '<tr><td class="demand-order-product-select"><input type="checkbox" name="productId" value="' +
        escapeHtml(line.id) + '" aria-label="选择' + escapeHtml(line.name) + '"></td><td>' +
        escapeHtml(line.name) + '</td><td class="num">' + quantity(required) + '</td><td class="num">' +
        quantity(arranged) + '</td><td class="num">' + quantity(remaining) + '</td></tr>';
    }).join('');
    dialog.innerHTML = '<form novalidate><div class="demand-dialog-head"><h2 id="orderProductDialogTitle">发起客户订单</h2>' +
      '<button class="demand-dialog-close" type="button" data-order-product-close aria-label="关闭">' +
      '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="demand-dialog-body"><p class="demand-dialog-copy">租船订舱单 ' + escapeHtml(row.demandNo) + '</p>' +
      '<div class="demand-data-table-wrap"><table class="demand-data-table demand-order-product-table" aria-label="选择客户订单商品">' +
      '<thead><tr><th scope="col" class="demand-order-product-select"><input type="checkbox" data-order-products-all aria-label="全选商品"></th>' +
      '<th scope="col">商品中文名</th><th scope="col" class="num">标准数量</th>' +
      '<th scope="col" class="num">已安排数量</th><th scope="col" class="num">未安排数量</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></div><div class="demand-dialog-footer">' +
      '<span class="demand-order-product-count" role="status" aria-live="polite">已选 0 项</span>' +
      '<button class="btn" type="button" data-order-product-close>取消</button>' +
      '<button class="btn primary" type="submit" disabled>确认</button></div></form>';
    const form = dialog.querySelector('form');
    const selectAll = form.querySelector('[data-order-products-all]');
    const inputs = Array.from(form.querySelectorAll('input[name="productId"]'));
    const submit = form.querySelector('button[type="submit"]');
    form.addEventListener('change', (event) => {
      if (event.target === selectAll) inputs.forEach((input) => { input.checked = selectAll.checked; });
      const count = inputs.filter((input) => input.checked).length;
      selectAll.checked = count === inputs.length;
      selectAll.indeterminate = count > 0 && count < inputs.length;
      submit.disabled = count === 0;
      form.querySelector('.demand-order-product-count').textContent = '已选 ' + count + ' 项';
      inputs.forEach((input) => input.closest('tr').classList.toggle('is-selected', input.checked));
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const selectedIds = inputs.filter((input) => input.checked).map((input) => input.value);
      if (submit.disabled || !selectedIds.length) return;
      submit.disabled = true;
      try {
        if (await onConfirm(selectedIds) !== false) closeDialog(dialog);
      } finally {
        submit.disabled = false;
      }
    });
    dialog.querySelectorAll('[data-order-product-close]').forEach((button) => {
      button.addEventListener('click', () => closeDialog(dialog));
    });
    openDialog(dialog);
  }

  function openRelatedOrdersDrawer(drawer, row) {
    if (!drawer || !row?.orders?.length) return;
    const orderRows = row.orders.map((order) => {
      const orderUrl = 'customer-order-detail-prototype.html?no=' + encodeURIComponent(order.id) +
        '&from=customer-demand-list-prototype.html' + (embedded ? '&embed=1' : '');
      const contract = order.contractNo
        ? '<div class="demand-related-contract"><strong>' + escapeHtml(order.contractNo) + '</strong><span>' +
          escapeHtml(order.contractVersion || '--') + ' · ' + escapeHtml(order.contractStatus || '--') + '</span></div>'
        : '<span class="demand-muted">未关联客户合同</span>';
      const products = (order.products || []).map((product) =>
        '<div class="demand-related-product"><strong>' + escapeHtml(product.name) + '</strong><span>' +
        escapeHtml(product.qty) + ' ' + escapeHtml(product.unit) + '</span></div>').join('');
      return '<tr><td><div class="demand-order-identity-title"><a class="demand-cell-link" href="' +
        orderUrl + '">' + escapeHtml(order.id) + '</a>' + statusTag(order.status, order.statusTone) +
        '</div></td><td>' + contract + '</td><td>' + (products || '--') + '</td></tr>';
    }).join('');
    drawer.innerHTML = '<div class="demand-logistics-drawer-shell demand-related-orders-shell">' +
      '<div class="demand-dialog-head"><div><h2 id="relatedOrdersDrawerTitle">查看客户订单（' +
      row.orders.length + '）</h2><span class="demand-logistics-drawer-caption">租船订舱单 ' +
      escapeHtml(row.demandNo) + ' · 客户 ' + escapeHtml(row.customer) + '</span></div>' +
      '<button class="demand-dialog-close" type="button" data-related-orders-close aria-label="关闭">' +
      '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="demand-related-orders-body"><div class="demand-data-table-wrap demand-related-orders-table-wrap">' +
      '<table class="demand-data-table demand-related-orders-table" aria-label="关联客户订单列表">' +
      '<thead><tr><th scope="col">客户订单</th><th scope="col">客户合同</th><th scope="col">订单商品及数量</th></tr></thead>' +
      '<tbody>' + orderRows + '</tbody></table></div></div></div>';
    drawer.onclick = (event) => {
      if (event.target === drawer || event.target.closest('[data-related-orders-close]')) closeDialog(drawer);
    };
    openDialog(drawer);
  }

  window.DemandUI = {
    embedded,
    showToast,
    escapeHtml,
    delay,
    openDialog,
    closeDialog,
    receiveCompanyField,
    bindReceiveCompany,
    receiveOrganization,
    notifyParent,
    statusTag,
    openOrderProductDialog,
    openRelatedOrdersDrawer,
    statusTone
  };
})();
