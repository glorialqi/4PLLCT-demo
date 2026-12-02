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

  function openRelatedOrdersDrawer(relatedOrdersDrawer, row) {
    if (!relatedOrdersDrawer || !row) return;
    const orders = Array.isArray(row.orders) ? row.orders : [];
    const orderRows = orders.map((order) => {
      const orderUrl = 'customer-order-detail-prototype.html?no=' + encodeURIComponent(order.id) + '&from=customer-demand-list-prototype.html' + (embedded ? '&embed=1' : '');
      const requirement = (row.origin || '--') + ' → ' + (row.destination || '--');
      return '<tr data-related-order-id="' + escapeHtml(order.id) + '">' +
        '<td><div class="demand-order-identity-title"><a class="demand-cell-link" href="' + orderUrl + '">' + escapeHtml(order.id) + '</a>' + statusTag(order.status, order.statusTone) + '</div>' +
          '<span class="demand-order-customer">' + escapeHtml(row.customer) + '</span>' +
          '<div class="demand-order-business-tags"><span class="demand-version-chip">' + escapeHtml(row.bizType || '出口') + '</span><span class="demand-version-chip">' + escapeHtml(row.transportType || '水运') + '</span><span class="demand-version-chip">件杂</span></div></td>' +
        '<td><div class="demand-related-product"><strong>' + escapeHtml(order.productName) + '</strong><span>' + escapeHtml(order.productQty) + ' ' + escapeHtml(order.productUnit) + '</span></div></td>' +
        '<td><div class="demand-order-requirement"><strong>' + escapeHtml(requirement) + '</strong><span>服务范围：' + escapeHtml(row.serviceScope || '运输') + '</span><span>最迟装运：' + escapeHtml(row.latestShipmentDate || '--') + '</span></div></td>' +
        '<td>' + escapeHtml(order.supplier || '--') + '</td>' +
        '<td>' + statusTag(order.status, order.statusTone) + '</td>' +
        '<td><div class="demand-order-vessel">' + statusTag(order.vesselDeclaration || '待宣船', order.vesselDeclarationTone || 'pending') + '<strong>' + escapeHtml(order.vesselDetail || '--') + '</strong><span>' + escapeHtml(order.vesselUpdatedAt || '--') + '</span></div></td>' +
        '<td><div class="demand-order-finance"><span>预收：' + escapeHtml(order.estimatedRevenue) + '</span><span>预成本：' + escapeHtml(order.estimatedCost) + '</span><strong>预毛利：' + escapeHtml(order.estimatedGross) + '</strong></div></td>' +
        '<td><div class="demand-order-finance"><span>实收：' + escapeHtml(order.actualRevenue) + '</span><span>实成本：' + escapeHtml(order.actualCost) + '</span><strong>实毛利：' + escapeHtml(order.actualGross) + '</strong></div></td>' +
        '<td><div class="demand-order-settlement"><span><b>对账</b>' + statusTag(order.reconciliationStatus, order.reconciliationStatus === '已对账' ? 'done' : 'pending') + '</span><span><b>开票</b>' + statusTag(order.invoiceStatus, order.invoiceStatus === '已开票' ? 'done' : 'pending') + '</span><span><b>收款</b>' + statusTag(order.receiptStatus, order.receiptStatus === '已收款' ? 'done' : 'pending') + '</span></div></td>' +
        '<td>' + escapeHtml(order.salesperson) + '</td>' +
        '<td>' + escapeHtml(order.department) + '</td>' +
        '<td>' + escapeHtml(order.company) + '</td>' +
        '<td><a class="btn link" href="' + orderUrl + '">查看</a></td>' +
      '</tr>';
    }).join('');
    const rows = orders.length
      ? '<div class="demand-data-table-wrap demand-related-orders-table-wrap"><table class="demand-data-table demand-related-orders-table" aria-label="关联客户订单列表"><thead><tr><th>客户订单与业务分类</th><th>商品标的及数量</th><th>客户要求</th><th>物流供应商</th><th>履约状态</th><th>宣船情况</th><th>预估收入 / 成本 / 毛利</th><th>实际收入 / 成本 / 毛利</th><th>客户侧结算状态</th><th>业务员</th><th>部门</th><th>公司</th><th>操作</th></tr></thead><tbody>' + orderRows + '</tbody></table></div>'
      : '<div class="demand-related-orders-empty"><svg aria-hidden="true"><use href="#p-order"/></svg><strong>暂无关联客户订单</strong><p>当前租船订舱单尚未生成客户订单。</p></div>';
    relatedOrdersDrawer.innerHTML = '<div class="demand-logistics-drawer-shell demand-related-orders-shell">' +
      '<div class="demand-dialog-head"><div><h2 id="relatedOrdersDrawerTitle">查看客户订单（' + orders.length + '）</h2><span class="demand-logistics-drawer-caption">租船订舱单 ' + escapeHtml(row.demandNo) + ' · 客户 ' + escapeHtml(row.customer) + '</span></div>' +
      '<button class="demand-dialog-close" type="button" data-related-orders-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="demand-related-orders-body">' + rows + '</div></div>';
    relatedOrdersDrawer.onclick = (event) => {
      if (event.target === relatedOrdersDrawer || event.target.closest('[data-related-orders-close]')) closeDialog(relatedOrdersDrawer);
    };
    openDialog(relatedOrdersDrawer);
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
    openRelatedOrdersDrawer,
    statusTone
  };
})();
