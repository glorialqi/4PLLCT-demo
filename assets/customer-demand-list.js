(function () {
  'use strict';

  const ui = window.DemandUI;
  const state = {
    status: 'all',
    page: 1,
    pageSize: 20,
    selected: new Set(),
    rows: []
  };

  const customers = ['KS00166635'];
  const contacts = ['王晓琳', '张启明', '陈思远', '林嘉怡', '周明轩', '赵宁'];
  const productNames = ['脱皮花生仁', '一级压榨花生油', '花生粕'];
  const productQuantities = [100, 24, 30];
  const businessTypes = ['出口', '进口', '内贸'];
  const serviceScopes = ['运输、仓储', '运输、报关清关', '仓储、报关清关', '运输、仓储、报关清关'];
  const transportTypes = ['水运', '汽运', '铁运'];
  const sourceSystems = ['SSP'];
  const sourceTypes = ['服务要求'];
  const ourCompanies = ['厦门建发物流有限公司', '建发物流（上海）有限公司'];
  const statusPattern = [
    'pending', 'received', 'rejected', 'received', 'completed',
    'received', 'pending', 'received', 'pending', 'rejected', 'received',
    'completed', 'received', 'pending', 'received', 'completed',
    'pending', 'received', 'received', 'pending', 'received',
    'rejected', 'completed', 'pending'
  ];
  const progressPattern = ['partial', 'none', 'complete', 'none', 'over', 'complete', 'partial', 'none', 'over', 'partial', 'none', 'complete'];
  const statusMeta = {
    pending: { label: '待接收', tone: 'pending' },
    received: { label: '执行中', tone: 'running' },
    rejected: { label: '已拒绝', tone: 'rejected' },
    completed: { label: '已完成', tone: 'done' }
  };
  const progressMeta = {
    none: { label: '未生成', tone: 'closed' },
    partial: { label: '部分生成', tone: 'pending' },
    complete: { label: '已全部生成', tone: 'done' },
    over: { label: '已全部生成 · 超额', tone: 'exception' }
  };

  const body = document.getElementById('demandTableBody');
  const tableScroll = document.getElementById('demandTableHost');
  const queryBody = document.getElementById('queryBody');
  const queryForm = document.getElementById('demandQueryForm');
  const pageSizeSelect = document.getElementById('pageSizeSelect');
  const pagerPages = document.getElementById('pagerPages');
  const pagerSummary = document.getElementById('pagerSummary');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const relatedOrdersDrawer = document.getElementById('relatedOrdersDrawer');
  const relationDialog = document.getElementById('relationDialog');
  const resetQueryBtn = document.getElementById('resetQueryBtn');
  const submitQueryBtn = document.getElementById('submitQueryBtn');
  const moreQueryBtn = document.getElementById('moreQueryBtn');
  const queryToggle = document.getElementById('queryToggle');
  const createdFrom = document.getElementById('queryCreatedFrom');
  const createdTo = document.getElementById('queryCreatedTo');
  const topRefreshBtn = document.getElementById('topRefreshBtn');

  state.rows = window.DemandData.makeRows();

  function statusClassForProgress(progress) {
    return progressMeta[progress] ? progressMeta[progress].tone : 'closed';
  }

  function getFilters() {
    return {
      demandNo: document.getElementById('queryDemandNo').value.trim().toLowerCase(),
      customer: document.getElementById('queryCustomer').value,
      sourceSystem: document.getElementById('querySourceSystem').value,
      sourceType: document.getElementById('querySourceType').value,
      sourceNo: document.getElementById('querySourceNo').value.trim().toLowerCase(),
      progress: document.getElementById('queryProgress').value,
      hasPendingVersion: document.getElementById('queryHasPendingVersion').value,
      contact: document.getElementById('queryContact').value.trim().toLowerCase(),
      bizType: document.getElementById('queryBizType').value,
      serviceScope: document.getElementById('queryServiceScope').value,
      transportType: document.getElementById('queryTransportType').value,
      createdFrom: createdFrom.value,
      createdTo: createdTo.value
    };
  }

  function filteredRows() {
    const filters = getFilters();
    return state.rows.filter((row) => {
      if (state.status !== 'all' && row.status !== state.status) return false;
      if (filters.demandNo && !row.demandNo.toLowerCase().includes(filters.demandNo)) return false;
      if (filters.customer && row.customer !== filters.customer) return false;
      if (filters.sourceSystem && row.sourceSystem !== filters.sourceSystem) return false;
      if (filters.sourceType && row.sourceType !== filters.sourceType) return false;
      if (filters.sourceNo && !row.sourceNo.toLowerCase().includes(filters.sourceNo)) return false;
      if (filters.progress && row.progress !== filters.progress) return false;
      if (filters.hasPendingVersion && String(Boolean(row.hasPendingVersion)) !== (filters.hasPendingVersion === 'yes' ? 'true' : 'false')) return false;
      if (filters.contact && !row.contact.toLowerCase().includes(filters.contact)) return false;
      if (filters.bizType && row.bizType !== filters.bizType) return false;
      if (filters.serviceScope && !row.serviceScope.includes(filters.serviceScope)) return false;
      if (filters.transportType && row.transportType !== filters.transportType) return false;
      if (filters.createdFrom && row.createdDate < filters.createdFrom) return false;
      if (filters.createdTo && row.createdDate > filters.createdTo) return false;
      return true;
    });
  }

  function detailUrl(row) {
    const params = new URLSearchParams({ no: row.demandNo, from: 'customer-demand-list-prototype.html', status: row.status, sourceNo: row.sourceNo });
    if (row.hasPendingVersion && row.pendingVersion) params.set('pendingVersion', row.pendingVersion.version);
    if (ui.embedded) params.set('embed', '1');
    return 'customer-demand-detail-v3-prototype.html?' + params.toString();
  }

  function renderStatusTabs() {
    document.querySelectorAll('.status-tab[data-status]').forEach((button) => {
      const key = button.dataset.status;
      const count = key === 'all' ? state.rows.length : state.rows.filter((row) => row.status === key).length;
      const label = key === 'all' ? '全部' : statusMeta[key].label;
      button.innerHTML = label + '(' + count + ')';
      button.classList.toggle('active', key === state.status);
      button.setAttribute('aria-selected', String(key === state.status));
    });
  }

  function updateSelectionUI() {
    document.querySelectorAll('[data-demand-no]').forEach((row) => {
      row.classList.toggle('is-selected', state.selected.has(row.dataset.demandNo));
    });
  }

  function acceptPendingVersion(row) {
    if (!row || !row.hasPendingVersion) return;
    row.version = row.pendingVersion && row.pendingVersion.version ? row.pendingVersion.version : 'V2';
    row.contact = '李娟';
    row.contactEmail = 'LJ@chinacnd.com';
    if (Array.isArray(row.lineItems) && row.lineItems[0]) row.lineItems[0].qty = 100;
    row.hasPendingVersion = false;
    row.pendingVersion = null;
    row.updatedAt = nowStamp();
    relationDialog.classList.remove('demand-version-drawer');
    ui.closeDialog(relationDialog);
    renderRows();
    ui.showToast('新版本已接收，租船订舱单当前版本更新为 ' + row.version, 'success');
  }

  function openRejectPendingVersion(row) {
    openRelationForm({
      title: '拒绝新版本',
      body: '<p class="demand-dialog-copy">拒绝后本次待接收新版本将关闭，租船订舱单继续保留当前执行中的 V1。</p>' +
        '<div class="demand-dialog-grid"><div class="demand-dialog-field field span-2"><label for="versionRejectReason">拒绝原因<span class="required">*</span></label><textarea id="versionRejectReason" name="reason" required placeholder="请填写拒绝原因"></textarea><div class="ui-field-message"></div></div></div>',
      confirmText: '确认拒绝',
      confirmClass: 'danger',
      onSubmit: async ({ form, submitBtn }) => {
        const reason = form.elements.reason;
        if (!reason.value.trim()) {
          UIState.setFieldState(reason, 'invalid', '请填写拒绝原因');
          reason.focus();
          return false;
        }
        UIState.setButtonLoading(submitBtn, true, '拒绝中');
        await ui.delay(300);
        row.versionRejectionReason = reason.value.trim();
        row.hasPendingVersion = false;
        row.pendingVersion = null;
        row.updatedAt = nowStamp();
        UIState.setButtonLoading(submitBtn, false);
        renderRows();
        ui.showToast('新版本已拒绝', 'success');
      }
    });
  }

  function openVersionComparison(row) {
    const pending = row.pendingVersion || {};
    const groups = Array.isArray(pending.fieldGroups) ? pending.fieldGroups : [];
    const valueHtml = (value) => value == null || value === '' ? '--' : ui.escapeHtml(value);
    const fieldSections = groups.map((group) => {
      const changedFields = (group.fields || []).filter(([, before, after]) => String(before) !== String(after));
      if (!changedFields.length) return '';
      const rows = changedFields.map(([field, before, after]) =>
        '<tr><td><strong>' + ui.escapeHtml(field) + '</strong></td>' +
        '<td>' + valueHtml(before) + '</td>' +
        '<td><strong>' + valueHtml(after) + '</strong></td></tr>'
      ).join('');
      return '<p class="demand-dialog-copy" style="margin-top:14px"><strong>' + ui.escapeHtml(group.title) + '</strong></p>' +
        '<div class="demand-data-table-wrap"><table class="demand-compare-table"><thead><tr><th style="width:28%">字段</th><th>变更前（V1 执行中）</th><th>变更后（' + ui.escapeHtml(pending.version || 'V2') + ' 待接收）</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }).join('');
    const products = Array.isArray(pending.products) ? pending.products : [];
    const productRows = products.map((item) => {
      const changeTone = item.changeType === '新增' ? 'done' : item.changeType === '删除' ? 'exception' : 'pending';
      return '<tr class="' + (String(item.version).indexOf('V2') === 0 ? 'is-new-version' : '') + '"><td><span class="demand-version-chip">' + ui.escapeHtml(item.version) + '</span><br>' + ui.statusTag(item.changeType || '变更前', changeTone) + '</td>' +
      '<td><strong>' + ui.escapeHtml(item.name) + '</strong><br><span class="demand-muted">' + ui.escapeHtml(item.description) + '</span><br><span class="demand-muted">' + ui.escapeHtml(item.nameEn) + '</span></td>' +
      '<td><strong>' + ui.escapeHtml(item.qty) + ' ' + ui.escapeHtml(item.unit) + '</strong><br><span class="demand-muted">包装 ' + ui.escapeHtml(item.packageQty) + ' ' + ui.escapeHtml(item.packageUnit) + '</span></td>' +
      '<td><span>单件重量 ' + ui.escapeHtml(item.pieceWeight) + '</span><br><span>规格 ' + ui.escapeHtml(item.spec) + '</span><br><span>层高 ' + ui.escapeHtml(item.layerHeight) + '</span></td>' +
      '<td><span>溢装 ' + ui.escapeHtml(item.overRate) + ' / 短装 ' + ui.escapeHtml(item.underRate) + '</span><br><span>单价 ' + ui.escapeHtml(item.unitPrice) + '</span><br><strong>金额 ' + ui.escapeHtml(item.amount) + ' ' + ui.escapeHtml(item.currency) + '</strong></td>' +
      '<td><span>' + ui.escapeHtml(item.contractNo) + '</span><br><span class="demand-muted">' + ui.escapeHtml(item.contractType) + '</span></td></tr>';
    }).join('');
    const tooltip = '来源系统 SSP 下发成功后完成版本维护，当前租船订舱单生成待接收新版本。列表仍展示执行中的 V1，以下仅展示有变化的字段及商品明细。';
    relationDialog.innerHTML = '<form id="versionCompareForm" novalidate>' +
      '<div class="demand-dialog-head"><div><h2 id="relationDialogTitle">查看新版本<span class="demand-version-help" tabindex="0" role="img" aria-label="' + ui.escapeHtml(tooltip) + '" data-tooltip="' + ui.escapeHtml(tooltip) + '">?</span></h2><span class="demand-logistics-drawer-caption">' + ui.escapeHtml(row.demandNo) + ' · 来源系统 ' + ui.escapeHtml(pending.sourceSystem || row.sourceSystem) + ' · 版本下发时间：' + ui.escapeHtml(pending.submittedAt || '--') + '</span></div><button class="demand-dialog-close" type="button" data-relation-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="demand-dialog-body">' +
        fieldSections +
        '<p class="demand-dialog-copy" style="margin-top:16px"><strong>商品明细（列表）</strong></p>' +
        '<div class="demand-data-table-wrap"><table class="demand-compare-table" aria-label="商品明细版本对比" style="table-layout:fixed;width:100%"><colgroup><col style="width:70px"><col style="width:120px"><col style="width:75px"><col style="width:85px"><col style="width:100px"><col style="width:120px"></colgroup><thead><tr><th>版本/变更</th><th>商品信息</th><th>数量/包装</th><th>重量/规格</th><th>费率/金额</th><th>合同信息</th></tr></thead><tbody>' + productRows + '</tbody></table></div>' +
      '</div>' +
      '<div class="demand-dialog-footer" style="justify-content:flex-end"><button class="btn danger" type="button" data-version-reject>拒绝</button><button class="btn primary" type="button" data-version-receive>接收</button></div>' +
      '</form>';
    const form = relationDialog.querySelector('#versionCompareForm');
    if (form) form.addEventListener('submit', (event) => event.preventDefault());
    relationDialog.classList.add('demand-version-drawer');
    relationDialog.querySelectorAll('[data-relation-close]').forEach((button) => {
      button.addEventListener('click', () => { ui.closeDialog(relationDialog); relationDialog.classList.remove('demand-version-drawer'); });
    });
    relationDialog.querySelector('[data-version-receive]').addEventListener('click', () => acceptPendingVersion(row));
    relationDialog.querySelector('[data-version-reject]').addEventListener('click', () => openRejectPendingVersion(row));
    ui.openDialog(relationDialog);
  }
  function openReceiveDialog(row) {
    const option = (value) => '<option value="' + ui.escapeHtml(value) + '" selected>' + ui.escapeHtml(value) + '</option>';
    openRelationForm({
      title: '接收租船订舱单',
      body: '<p class="demand-dialog-copy">请录入 4PL 侧组织信息。确认后租船订舱单进入执行中状态。</p>' +
        '<div class="demand-dialog-grid">' +
        '<div class="demand-dialog-field field"><label for="listReceiveSalesperson">业务员<span class="required">*</span></label><select id="listReceiveSalesperson" name="salesperson" required>' + option('李琛') + '</select><div class="ui-field-message"></div></div>' +
        '<div class="demand-dialog-field field"><label for="listReceiveDepartment">业务员部门<span class="required">*</span></label><select id="listReceiveDepartment" name="department" required>' + option('业务一部') + '</select><div class="ui-field-message"></div></div>' +
        '<div class="demand-dialog-field field"><label for="listReceiveBusinessUnit">业务员经营单位</label><input id="listReceiveBusinessUnit" name="businessUnit" value="供应链物流科技" readonly></div>' +
        '<div class="demand-dialog-field field"><label for="listReceiveAccountingGroup">业务员核算组<span class="required">*</span></label><select id="listReceiveAccountingGroup" name="accountingGroup" required>' + option('业务一部') + '</select><div class="ui-field-message"></div></div>' +
        '<div class="demand-dialog-field field"><label for="listReceiveSalesmanCompany">业务员公司<span class="required">*</span></label><select id="listReceiveSalesmanCompany" name="salesmanCompany" required>' + option('厦门建发生生物流有限公司') + '</select><div class="ui-field-message"></div></div>' +
        ui.receiveCompanyField(row.ourCompany) +
        '</div>',
      confirmText: '确认接收',
      onMount: ({ form }) => ui.bindReceiveCompany(form),
      onSubmit: async ({ form, submitBtn }) => {
        if (submitBtn.disabled) return false;
        const requiredNames = ['salesperson', 'department', 'accountingGroup', 'salesmanCompany'];
        const valid = requiredNames.every((name) => Boolean(form.elements[name].value.trim()));
        if (!valid) return false;
        const receipt = ui.receiveOrganization(form, nowStamp());
        UIState.setButtonLoading(submitBtn, true, '接收中');
        await ui.delay(320);
        UIState.setButtonLoading(submitBtn, false);
        if (!window.DemandData.saveReceipt(row.demandNo, receipt)) {
          ui.showToast('接收结果保存失败，请重试', 'error');
          return false;
        }
        row.status = 'received';
        row.progress = 'none';
        row.orderCount = 0;
        row.orders = [];
        Object.assign(row, receipt, { updatedAt: receipt.receivedAt });
        renderRows();
        ui.showToast('租船订舱单 ' + row.demandNo + ' 已接收', 'success');
      }
    });
  }

  function openRejectDialog(row) {
    openRelationForm({
      title: '拒绝租船订舱单',
      body: '<p class="demand-dialog-copy">拒绝后该租船订舱单进入已拒绝状态，请填写拒绝原因。</p>' +
        '<div class="demand-dialog-grid"><div class="demand-dialog-field field span-2"><label for="listRejectReason">拒绝原因<span class="required">*</span></label><textarea id="listRejectReason" name="reason" required placeholder="请填写拒绝原因"></textarea><div class="ui-field-message"></div></div></div>',
      confirmText: '确认拒绝',
      confirmClass: 'danger',
      onSubmit: async ({ form, submitBtn }) => {
        const reason = form.elements.reason;
        if (!reason.value.trim()) {
          UIState.setFieldState(reason, 'invalid', '请填写拒绝原因');
          reason.focus();
          return false;
        }
        UIState.setButtonLoading(submitBtn, true, '拒绝中');
        await ui.delay(320);
        row.status = 'rejected';
        row.progress = 'none';
        row.orderCount = 0;
        row.orders = [];
        row.rejectionReason = reason.value.trim();
        row.updatedAt = nowStamp();
        UIState.setButtonLoading(submitBtn, false);
        renderRows();
        ui.showToast('租船订舱单 ' + row.demandNo + ' 已拒绝', 'success');
      }
    });
  }

  function renderProductQuantity(row) {
    const items = Array.isArray(row.lineItems) ? row.lineItems : [];
    if (!items.length) return '<span class="demand-muted">--</span>';
    const lines = items.map((item) =>
      (item.name || '--') + ' ' + (item.qty == null ? '--' : item.qty) + ' ' + (item.unit || '') +
      '，已生成 ' + (item.generatedQty == null ? 0 : item.generatedQty) + ' ' + (item.unit || '')
    );
    const visible = lines.length > 2 ? lines.slice(0, 2).concat(['等' + lines.length + '个商品']) : lines;
    return '<div class="demand-product-quantity" title="' + ui.escapeHtml(lines.join('\n')) + '">' +
      visible.map((line) => '<span>' + ui.escapeHtml(line) + '</span>').join('') + '</div>';
  }

  function renderRows() {
    const rows = filteredRows();
    const pageCount = Math.max(1, Math.ceil(rows.length / state.pageSize));
    if (state.page > pageCount) state.page = pageCount;
    const start = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(start, start + state.pageSize);

    body.innerHTML = pageRows.map((row) => {
      const status = statusMeta[row.status];
      const progress = progressMeta[row.progress];
      const startOrderUrl = 'customer-order-detail-prototype.html?mode=create&from=customer-demand-list-prototype.html&demandNo=' + encodeURIComponent(row.demandNo) + (ui.embedded ? '&embed=1' : '');
      const viewCustomerOrdersAction = row.orderCount
        ? '<button class="btn link" type="button" data-view-customer-orders="' + ui.escapeHtml(row.demandNo) + '">查看客户订单</button>'
        : '';
      let rowActions = '';
      if (row.status === 'pending') {
        rowActions = '<button class="btn link" type="button" data-list-action="receive" data-demand-no="' + ui.escapeHtml(row.demandNo) + '">接收</button><button class="btn link" type="button" data-list-action="reject" data-demand-no="' + ui.escapeHtml(row.demandNo) + '">拒绝</button>';
      } else if (row.status === 'received') {
        rowActions = '<a class="btn link" href="' + startOrderUrl + '">发起客户订单</a>' + viewCustomerOrdersAction +
          (row.hasPendingVersion ? '<button class="btn link" type="button" data-view-new-version="' + ui.escapeHtml(row.demandNo) + '">查看新版本</button>' : '');
      } else if (row.status === 'completed') {
        rowActions = viewCustomerOrdersAction;
      } else {
        rowActions = '';
      }
      return '<tr class="' + (row.hasPendingVersion ? 'has-pending-version' : '' ) + '" data-demand-no="' + ui.escapeHtml(row.demandNo) + '" data-status="' + row.status + '" tabindex="0">' +
        '<td class="sticky-no"><a class="cell-link" href="' + ui.escapeHtml(detailUrl(row)) + '">' + ui.escapeHtml(row.demandNo) + '</a></td>' +
        '<td><span class="demand-version-chip">' + ui.escapeHtml(row.version || 'V1') + '</span></td>' +
        '<td>' + ui.statusTag(status.label, status.tone) + '</td>' +
        '<td>' + ui.statusTag(progress.label, progress.tone) + '</td>' +
        '<td><span class="truncate-cell" title="' + ui.escapeHtml(row.customer) + '">' + ui.escapeHtml(row.customer) + '</span></td>' +
        '<td><span class="truncate-cell" title="' + ui.escapeHtml(row.ourCompany) + '">' + ui.escapeHtml(row.ourCompany) + '</span></td>' +
        '<td>' + renderProductQuantity(row) + '</td>' +
        '<td><span class="demand-service-route" title="' + ui.escapeHtml(row.origin || '') + ' → ' + ui.escapeHtml(row.destination || '') + '">' + ui.escapeHtml(row.origin || '--') + ' → ' + ui.escapeHtml(row.destination || '--') + '</span></td>' +
        '<td class="nowrap">' + ui.escapeHtml(row.latestShipmentDate || '--') + '</td>' +
        '<td class="nowrap">' + ui.escapeHtml(row.sourceSystem) + '</td>' +
        '<td class="nowrap">' + ui.escapeHtml(row.sourceType) + '</td>' +
        '<td class="nowrap"><span class="cell-link">' + ui.escapeHtml(row.sourceNo) + '</span></td>' +
        '<td class="nowrap">' + ui.escapeHtml(row.contact) + '</td>' +
        '<td class="nowrap">' + ui.escapeHtml(row.receivedAt) + '</td>' +
        '<td class="nowrap">' + ui.escapeHtml(row.updatedAt) + '</td>' +
        '<td class="sticky-action"><div class="demand-list-row-actions">' + rowActions + '</div></td>' +
      '</tr>';
    }).join('');

    pagerSummary.textContent = rows.length === 0
      ? '共 0 条'
      : '共 ' + rows.length + ' 条 · 当前 ' + (start + 1) + '-' + Math.min(start + state.pageSize, rows.length) + ' 条';

    pagerPages.innerHTML = Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1;
      return '<button type="button" class="' + (page === state.page ? 'active' : '') + '" data-page="' + page + '" aria-label="第 ' + page + ' 页" aria-current="' + (page === state.page ? 'page' : 'false') + '">' + page + '</button>';
    }).join('');

    prevPageBtn.disabled = state.page <= 1;
    nextPageBtn.disabled = state.page >= pageCount;
    pageSizeSelect.value = String(state.pageSize);

    updateSelectionUI();

    if (rows.length === 0) {
      if (window.UIState) {
        UIState.setTableState(tableScroll, {
          state: 'empty',
          preserveHeader: true,
          title: '未找到匹配的客户需求',
          message: '请调整查询条件，或重置后查看全部客户需求。',
          actionLabel: '重置查询',
          onAction: resetQuery
        });
      }
    } else if (window.UIState && tableScroll.getAttribute('aria-busy') !== 'true') {
      UIState.clearTableState(tableScroll);
    }

    renderStatusTabs();
  }

  function validateDateRange() {
    if (!createdFrom.value || !createdTo.value || createdFrom.value <= createdTo.value) {
      if (createdTo.getAttribute('aria-invalid') === 'true') UIState.clearFieldState(createdTo);
      return true;
    }
    UIState.setFieldState(createdTo, 'invalid', '结束日期不能早于开始日期');
    createdTo.focus();
    return false;
  }

  async function runQuery() {
    if (!validateDateRange()) return;
    if (!window.UIState) {
      renderRows();
      return;
    }
    UIState.setButtonLoading(submitQueryBtn, true, '查询中');
    UIState.setTableState(tableScroll, {
      state: 'loading',
      preserveHeader: true,
      title: '正在查询客户需求…',
      message: '正在应用筛选条件，请稍候。',
      rows: 6
    });
    await ui.delay(320);
    state.page = 1;
    UIState.clearTableState(tableScroll);
    renderRows();
    UIState.setButtonLoading(submitQueryBtn, false);
    ui.showToast('查询完成');
  }

  function resetQuery() {
    queryForm.reset();
    state.status = 'all';
    state.page = 1;
    state.selected.clear();
    if (window.UIState) {
      queryForm.querySelectorAll('input, select').forEach((control) => UIState.clearFieldState(control));
      UIState.clearTableState(tableScroll);
    }
    renderRows();
    ui.showToast('查询条件已重置');
  }

  function setExtendedVisible(visible) {
    queryBody.querySelectorAll('.extended-filter').forEach((field) => {
      field.hidden = !visible;
    });
    moreQueryBtn.textContent = visible ? '收起' : '查看更多';
    moreQueryBtn.setAttribute('aria-expanded', String(visible));
  }

  function nextDemandNo() {
    const max = state.rows.reduce((value, row) => Math.max(value, Number(row.demandNo.slice(-4)) || 0), 0);
    return 'XQ20261028' + String(max + 1).padStart(4, '0');
  }

  function nowStamp() {
    const date = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function selectedRows() {
    return state.rows.filter((row) => state.selected.has(row.demandNo));
  }

  function openRelationInfo(title, message) {
    relationDialog.classList.remove('demand-version-drawer');
    relationDialog.innerHTML = '<form id="relationForm" novalidate><div class="demand-dialog-head"><h2 id="relationDialogTitle">' + ui.escapeHtml(title) + '</h2><button class="demand-dialog-close" type="button" data-relation-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div class="demand-dialog-body"><p class="demand-dialog-copy">' + ui.escapeHtml(message) + '</p></div><div class="demand-dialog-footer"><button class="btn primary" type="submit">知道了</button></div></form>';
    relationDialog.querySelector('[data-relation-close]').addEventListener('click', () => ui.closeDialog(relationDialog));
    relationDialog.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      ui.closeDialog(relationDialog);
    });
    ui.openDialog(relationDialog);
  }

  function openRelationForm(options) {
    relationDialog.classList.remove('demand-version-drawer');
    relationDialog.innerHTML = '<form id="relationForm" novalidate>' +
      '<div class="demand-dialog-head"><h2 id="relationDialogTitle">' + ui.escapeHtml(options.title) + '</h2><button class="demand-dialog-close" type="button" data-relation-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="demand-dialog-body">' + options.body + '</div>' +
      '<div class="demand-dialog-footer"><button class="btn" type="button" data-relation-close>取消</button><button class="btn ' + (options.confirmClass || 'primary') + '" type="submit" id="relationSubmitBtn">' + ui.escapeHtml(options.confirmText) + '</button></div>' +
      '</form>';
    const form = document.getElementById('relationForm');
    const submitBtn = document.getElementById('relationSubmitBtn');
    relationDialog.querySelectorAll('[data-relation-close]').forEach((button) => {
      button.addEventListener('click', () => ui.closeDialog(relationDialog));
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (options.onSubmit && await options.onSubmit({ form, submitBtn }) === false) return;
      ui.closeDialog(relationDialog);
    });
    ui.openDialog(relationDialog);
    options.onMount?.({ form, submitBtn });
  }

  function openMergeDialog(rows) {
    const customerNames = [...new Set(rows.map((row) => row.customer))];
    if (customerNames.length > 1) {
      openRelationInfo('暂不能合并', '所选客户需求属于不同客户。请选择同一客户的需求后再合并。');
      return;
    }
    if (rows.some((row) => !['created', 'pending', 'rejected'].includes(row.status))) {
      openRelationInfo('暂不能合并', '已接收或已完成的需求已经进入履约链路，不能直接合并。请只选择创建、待接收或已驳回状态的需求。');
      return;
    }
    const body = '<p class="demand-dialog-copy">将所选 ' + rows.length + ' 条客户需求合并为一条创建状态需求。原需求单号将不再在列表中展示。</p>' +
      '<div class="demand-data-table-wrap"><table class="demand-compare-table"><thead><tr><th>客户需求单号</th><th>当前状态</th><th>需求行数</th></tr></thead><tbody>' +
      rows.map((row) => '<tr><td>' + ui.escapeHtml(row.demandNo) + '</td><td>' + statusMeta[row.status].label + '</td><td>' + row.lineCount + '</td></tr>').join('') +
      '</tbody></table></div><div class="demand-dialog-grid" style="margin-top:12px"><div class="demand-dialog-field field span-2"><label for="mergeReason">合并原因<span class="required">*</span></label><textarea id="mergeReason" name="reason" required placeholder="请填写合并原因"></textarea><div class="ui-field-message"></div></div></div>';
    openRelationForm({
      title: '合并客户需求',
      body,
      confirmText: '确认合并',
      onSubmit: async ({ form, submitBtn }) => {
        const reason = form.elements.reason;
        if (!reason.value.trim()) {
          UIState.setFieldState(reason, 'invalid', '请填写合并原因');
          reason.focus();
          return false;
        }
        UIState.setButtonLoading(submitBtn, true, '合并中');
        await ui.delay(320);
        const first = rows[0];
        const lineItems = rows.flatMap((row) => row.lineItems || []);
        const newRow = {
          demandNo: nextDemandNo(), status: 'created', progress: 'none', version: 'V1', hasPendingVersion: false,
          customer: first.customer, contact: first.contact, serviceReq: '--', upstreamDemand: '--',
          bizType: first.bizType, serviceScope: first.serviceScope, transportType: first.transportType, sourceSystem: '手工创建',
          lineCount: lineItems.length, lineItems, overLines: 0, orderCount: 0, receivedAt: '--', updatedAt: nowStamp(), createdDate: nowStamp().slice(0, 10)
        };
        const selectedNos = new Set(rows.map((row) => row.demandNo));
        state.rows = state.rows.filter((row) => !selectedNos.has(row.demandNo));
        state.rows.unshift(newRow);
        state.selected.clear();
        state.page = 1;
        renderRows();
        ui.showToast('已合并为 ' + newRow.demandNo, 'success');
      }
    });
  }

  function openSplitDialog(row) {
    if (!['created', 'pending', 'rejected'].includes(row.status)) {
      openRelationInfo('暂不能拆分', '已接收或已完成的需求已经进入履约链路，不能直接拆分。请只选择创建、待接收或已驳回状态的需求。');
      return;
    }
    const lines = row.lineItems || [];
    if (lines.length < 2) {
      openRelationInfo('暂不能拆分', '当前客户需求仅有一条商品行，无法继续拆分。');
      return;
    }
    const body = '<p class="demand-dialog-copy">选择需要拆出的商品行。拆分后将生成一条新的创建状态需求，原需求保留其余商品行。</p>' +
      '<div class="demand-data-table-wrap"><table class="demand-compare-table"><thead><tr><th>选择</th><th>商品名称</th><th>需求数量</th><th>拆出后归属</th></tr></thead><tbody>' +
      lines.map((line, index) => '<tr><td><input type="checkbox" class="split-line-check" data-index="' + index + '" aria-label="拆分 ' + ui.escapeHtml(line.name) + '"></td><td>' + ui.escapeHtml(line.name) + '</td><td>' + line.qty + ' ' + line.unit + '</td><td>新客户需求</td></tr>').join('') +
      '</tbody></table></div><div class="demand-dialog-grid" style="margin-top:12px"><div class="demand-dialog-field field span-2"><label for="splitReason">拆分原因<span class="required">*</span></label><textarea id="splitReason" name="reason" required placeholder="请填写拆分原因"></textarea><div class="ui-field-message"></div></div></div><div class="demand-dialog-note" id="splitError" hidden></div>';
    openRelationForm({
      title: '拆分客户需求',
      body,
      confirmText: '确认拆分',
      onSubmit: async ({ form, submitBtn }) => {
        const reason = form.elements.reason;
        const checks = Array.from(form.querySelectorAll('.split-line-check')).filter((checkbox) => checkbox.checked);
        const error = document.getElementById('splitError');
        if (!reason.value.trim()) {
          UIState.setFieldState(reason, 'invalid', '请填写拆分原因');
          reason.focus();
          return false;
        }
        if (checks.length === 0 || checks.length === lines.length) {
          error.hidden = false;
          error.className = 'demand-dialog-note is-error';
          error.textContent = checks.length === 0 ? '请至少选择一条需要拆出的商品行。' : '至少保留一条商品行在原需求中，不能全部拆出。';
          return false;
        }
        UIState.setButtonLoading(submitBtn, true, '拆分中');
        await ui.delay(320);
        const selectedIndexes = new Set(checks.map((checkbox) => Number(checkbox.dataset.index)));
        const splitItems = lines.filter((line, index) => selectedIndexes.has(index));
        const remainItems = lines.filter((line, index) => !selectedIndexes.has(index));
        const newRow = {
          ...row,
          demandNo: nextDemandNo(), status: 'created', progress: 'none', version: 'V1', hasPendingVersion: false,
          serviceReq: '--', upstreamDemand: '--', sourceSystem: '手工创建',
          lineCount: splitItems.length, lineItems: splitItems, overLines: 0, orderCount: 0, receivedAt: '--', updatedAt: nowStamp(), createdDate: nowStamp().slice(0, 10)
        };
        row.lineItems = remainItems;
        row.lineCount = remainItems.length;
        row.updatedAt = nowStamp();
        state.rows.unshift(newRow);
        state.selected.clear();
        state.page = 1;
        renderRows();
        ui.showToast('已拆分为 ' + newRow.demandNo, 'success');
      }
    });
  }

  function openRelationAction() {
    const rows = selectedRows();
    if (rows.length === 0) return;
    if (rows.length === 1) openSplitDialog(rows[0]);
    else openMergeDialog(rows);
  }

  moreQueryBtn.addEventListener('click', () => {
    setExtendedVisible(moreQueryBtn.getAttribute('aria-expanded') !== 'true');
  });
  queryToggle.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      queryToggle.click();
    }
  });
  submitQueryBtn.addEventListener('click', runQuery);
  resetQueryBtn.addEventListener('click', resetQuery);
  queryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    runQuery();
  });
  queryForm.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
      event.preventDefault();
      runQuery();
    }
  });
  queryForm.addEventListener('input', (event) => {
    if (event.target === createdTo && createdTo.getAttribute('aria-invalid') === 'true' && window.UIState) {
      UIState.clearFieldState(createdTo);
    }
  });

  document.querySelectorAll('.status-tab[data-status]').forEach((button) => {
    button.addEventListener('click', () => {
      state.status = button.dataset.status;
      state.page = 1;
      state.selected.clear();
      renderRows();
    });
  });

  pagerPages.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page]');
    if (!button) return;
    state.page = Number(button.dataset.page);
    renderRows();
  });
  prevPageBtn.addEventListener('click', () => {
    if (state.page <= 1) return;
    state.page -= 1;
    renderRows();
  });
  nextPageBtn.addEventListener('click', () => {
    const count = Math.ceil(filteredRows().length / state.pageSize);
    if (state.page >= count) return;
    state.page += 1;
    renderRows();
  });
  pageSizeSelect.addEventListener('change', () => {
    state.pageSize = Number(pageSizeSelect.value);
    state.page = 1;
    state.selected.clear();
    renderRows();
  });
  const addDemandBtn = document.getElementById('addDemandBtn');
  if (addDemandBtn) {
    addDemandBtn.addEventListener('click', () => {
      const params = new URLSearchParams({ from: 'customer-demand-list-prototype.html', mode: 'new', status: 'created' });
      if (ui.embedded) params.set('embed', '1');
      window.location.href = 'customer-demand-detail-v3-prototype.html?' + params.toString();
    });
  }

  body.addEventListener('click', (event) => {
    const actionButton = event.target.closest('[data-list-action]');
    if (actionButton) {
      const row = state.rows.find((item) => item.demandNo === actionButton.dataset.demandNo);
      if (row) {
        if (actionButton.dataset.listAction === 'receive') openReceiveDialog(row);
        else openRejectDialog(row);
      }
      return;
    }
    const versionButton = event.target.closest('[data-view-new-version]');
    if (versionButton) {
      const row = state.rows.find((item) => item.demandNo === versionButton.dataset.viewNewVersion);
      if (row) openVersionComparison(row);
      return;
    }
    const button = event.target.closest('[data-view-customer-orders]');
    if (!button) return;
    ui.openRelatedOrdersDrawer(relatedOrdersDrawer, state.rows.find((row) => row.demandNo === button.dataset.viewCustomerOrders));
  });
  body.addEventListener('dblclick', (event) => {
    if (event.target.closest('a, button, input, label')) return;
    const row = event.target.closest('tr[data-demand-no]');
    if (row) window.location.href = row.querySelector('.sticky-no .cell-link').href;
  });
  body.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.target.closest('a, button, input')) return;
    const row = event.target.closest('tr[data-demand-no]');
    if (row) window.location.href = row.querySelector('.sticky-no .cell-link').href;
  });

  topRefreshBtn.addEventListener('click', runQuery);
  document.getElementById('topExternalLink').addEventListener('click', (event) => {
    if (!ui.embedded) return;
    event.preventDefault();
    window.open(window.location.href.replace(/[?&]embed=1/, ''), '_blank', 'noopener');
  });

  window.addEventListener('offline', () => {
    if (window.UIState) {
      UIState.setTableState(tableScroll, {
        state: 'offline',
        preserveHeader: true,
        title: '网络连接已断开',
        message: '列表暂时无法刷新，恢复网络后可重新查询。',
        actionLabel: '重新查询',
        onAction: runQuery
      });
    }
  });
  window.addEventListener('online', () => {
    ui.showToast('网络已恢复', 'success');
    renderRows();
  });

  setExtendedVisible(false);
  renderRows();
  ui.notifyParent('customer-demand-list', 'list');
})();

































