/* Hydrate the customer-order detail page from the record selected in the list
   or tracking page. Keeps the prototype static while making cross-page values
   and refresh recovery deterministic. */
(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const orderNo = params.get('no');
  const data = window.PrototypeData;
  const logisticsDemandNo = params.get('logisticsDemandNo');
  const demandOrder = logisticsDemandNo && data?.listLogisticsDrafts().find(({ no, order }) => no === logisticsDemandNo && order.no === orderNo)?.order;
  const versions = window.CustomerOrderVersions;
  const versionInfo = orderNo ? versions.info(orderNo) : {};
  const requested = params.get('version');
  const historical = params.get('history') === '1';
  const editingVersion = params.get('maintenance') === '1' && versionInfo.pending?.orderVersion === requested;
  const planForm = window.BookingPlanForm;
  const sourceRecord = planForm?.record || orderNo && (historical
    ? [versionInfo.active, ...(versionInfo.history || [])].find((entry) => entry?.orderVersion === requested)
    : editingVersion ? versionInfo.pending : (demandOrder || versionInfo.active));
  if (!sourceRecord) {
    renderActualFees();
    bindCostProfitTabs();
    return;
  }
  const statusOverride = params.get('status');
  const record = { ...sourceRecord, status: planForm ? (planForm.readonly ? '待审核' : '创建')
    : (historical || editingVersion ? null : statusOverride) || sourceRecord.status };

  const scope = document.getElementById('orderDetailForm');
  if (!scope) return;
  const dirtyIndicator = document.getElementById('detailDirtyIndicator');
  const chips = document.getElementById('consignmentChips');
  const chipCount = document.getElementById('consignmentCount');
  const consignmentInput = document.getElementById('customerOrderNoInput');
  let draftSaveTimer = null;

  const controls = () => Array.from(scope.querySelectorAll('input, select, textarea'));
  const controlByLabel = (label) => controls().find((control) => control.getAttribute('aria-label') === label);

  function setControl(label, value) {
    if (value === undefined || value === null) return;
    const control = controlByLabel(label);
    if (!control) return;
    if (control.tagName === 'SELECT') {
      const option = Array.from(control.options).find((item) => item.value === String(value) || item.textContent.trim() === String(value));
      if (option) control.value = option.value;
      else if ((planForm && value !== '') || control.hasAttribute('data-order-extra-field')) {
        control.add(new Option(String(value), String(value), false, true));
      }
    } else {
      control.value = String(value);
    }
  }

  function setTitle(title) {
    const titleNode = document.querySelector('.page-title');
    if (titleNode) {
      const textNode = Array.from(titleNode.childNodes).find((node) => node.nodeType === Node.TEXT_NODE && node.nodeValue.trim());
      if (textNode) textNode.nodeValue = title + ' ';
      else titleNode.insertBefore(document.createTextNode(title + ' '), titleNode.firstChild);
    }
    const breadcrumb = document.querySelector('.breadcrumb strong');
    if (breadcrumb) breadcrumb.textContent = title;
    const srTitle = document.querySelector('h1.sr-only');
    if (srTitle) srTitle.textContent = title;
    document.title = title + ' - OMS原型';
  }

  function normalizeScope(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return String(value || '').split(/[、,，\s]+/).map((item) => item.trim()).filter(Boolean);
  }

  function renderConsignments(values) {
    const list = Array.isArray(values) ? values.filter(Boolean) : [];
    if (consignmentInput) {
      consignmentInput.value = list[0] || '';
      return;
    }
    if (!chips) return;
    chips.innerHTML = list.map((value) => `
      <span class="consignment-chip" data-value="${String(value).replace(/[&<>"']/g, '')}">
        <span title="${String(value)}">${String(value)}</span>
        <button class="chip-remove" type="button" aria-label="删除客户单号 ${String(value)}">×</button>
      </span>`).join('');
    if (chipCount) chipCount.textContent = list.length + ' 个';
  }

  function renderServiceScope(values) {
    const host = document.querySelector('.multi-control[aria-label="服务范围"]');
    if (!host) return;
    const addButton = host.querySelector('.multi-add');
    host.querySelectorAll('.mini-tag').forEach((node) => node.remove());
    normalizeScope(values).forEach((value) => {
      const tag = document.createElement('span');
      tag.className = 'mini-tag';
      tag.textContent = value;
      host.insertBefore(tag, addButton);
    });
    if (addButton) addButton.dataset.toast = '已选服务范围：' + normalizeScope(values).join('、');
  }

  function fallbackContract() {
    const digits = record.no.replace(/\D/g, '').slice(-10);
    return {
      no: '—',
      version: '—',
      status: '未创建',
      signMethod: 'E建签签约',
      principalName: record.contact || record.sales || '—',
      principalPhone: record.phone || '—',
      principalAddress: '中国厦门市环岛东路1699号建发国际大厦27楼',
      principalEmail: record.email || '—',
      counterpartyName: record.contact || '—',
      counterpartyPhone: record.phone || '—',
      counterpartyAddress: record.address || '—',
      counterpartyEmail: record.email || '—'
    };
  }

  const viewableContractStatuses = new Set(['创建', '待审', '待签约', '签约中', '已生效']);
  const contract = { ...fallbackContract(), ...(record.contract || {}) };
  contract.status = contract.status?.trim() || '未创建';
  contract.originalAttached ??= contract.status === '已生效';
  const canViewContractInfo = () => viewableContractStatuses.has(contract.status);
  const contractTime = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const contractReference = () => [contract.no, contract.version].filter((value) => value && value !== '—').join(' · ');
  const canStartContract = () => !historical && !editingVersion
    && ['待履约', '履约中'].includes(record.status)
    && ['待安排', '部分安排', '已安排'].includes(data.customerOrderDisplayStatus(record))
    && ['', '未生成', '未创建'].includes(contract.status);

  function contractActions() {
    const actions = [];
    if (canStartContract()) actions.push('generateCrmContractBtn');
    if (record.status === '已取消' || contract.approvals?.void?.status === '审批中') return actions;
    if (contract.status === '待签约') actions.push('initiateSignBtn');
    if (contract.status === '签约中') {
      actions.push('withdrawSignBtn');
      if (contract.signMethod === '线下签约') actions.push('downloadContractAttachmentsBtn', 'reclaimOriginalBtn');
    }
    return actions;
  }

  function approvalEntry(kind, status, content, previous) {
    const time = contractTime();
    return {
      no: previous?.no || (kind === 'void' ? 'CRM-V-' : 'CRM-A-') + record.no,
      status, content: previous?.content || content,
      history: [{ time, status, actor: document.body.dataset.currentUser || '李琪' }, ...(previous?.history || [])]
    };
  }

  function saveContract(next, orderStatus) {
    if (!navigator.onLine || window.PrototypeRuntime?.consumeFailure('orderContract') === 'timeout') {
      contract.sync = { result: '失败', reason: '合同同步失败，请重试。', time: contractTime() };
      if (!document.getElementById('contractDialog').hidden) renderContractInfo();
      return false;
    }
    const stored = { ...next, sync: { result: '成功', time: contractTime() } };
    if (!versions.updateContract(record.no, record.orderVersion, stored, orderStatus)) return false;
    Object.assign(contract, stored);
    record.contract = { ...contract };
    if (orderStatus) record.status = orderStatus;
    renderContract();
    return true;
  }

  function syncNewVersionIndicator() {
    const pending = !historical && !editingVersion && versions.comparison(record.no)?.pending;
    const badge = document.getElementById('orderNewVersionBadge');
    const button = document.getElementById('viewNewVersionBtn');
    if (badge) {
      badge.hidden = !pending;
      badge.textContent = pending ? '存在新版本 V' + pending.orderVersion : '';
    }
    if (button) button.hidden = !pending;
  }

  function actualFeeAmount(value) {
    const amount = Number(value || 0);
    return Number.isFinite(amount)
      ? amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '0.00';
  }

  function actualFeeRowsMarkup(items) {
    if (!Array.isArray(items) || !items.length) {
      return '<tr><td colspan="19" class="actual-fee-empty">暂无实际费用数据</td></tr>';
    }
    const embedded = window.self !== window.top || new URLSearchParams(window.location.search).get('embed') === '1';
    return items.map((item) => {
      const logisticsNo = item.logisticsDemandNo || '';
      const logisticsUrl = logisticsNo
        ? 'logistics-demand-detail-prototype.html?no=' + encodeURIComponent(logisticsNo) + (embedded ? '&embed=1' : '')
        : '';
      const logisticsCell = logisticsUrl
        ? '<a class="actual-fee-link" href="' + logisticsUrl + '">' + logisticsNo + '</a>'
        : '--';
      return '<tr>' +
        '<td>' + String(item.feeItem || '--') + '</td>' +
        '<td>' + String(item.settlementParty || '--') + '</td>' +
        '<td class="num">' + String(item.taxRate ?? '--') + '</td>' +
        '<td>' + String(item.ppcc || '--') + '</td>' +
        '<td class="num">' + actualFeeAmount(item.unitPrice) + '</td>' +
        '<td>' + String(item.currency || '--') + '</td>' +
        '<td class="num">' + String(item.quantity ?? '--') + '</td>' +
        '<td>' + String(item.unit || '--') + '</td>' +
        '<td>' + String(item.containerType || '--') + '</td>' +
        '<td class="num">' + actualFeeAmount(item.originalAmount) + '</td>' +
        '<td class="num">' + String(item.exchangeRate ?? '--') + '</td>' +
        '<td class="num">' + actualFeeAmount(item.localAmount) + '</td>' +
        '<td>' + String(item.remark || '--') + '</td>' +
        '<td>' + logisticsCell + '</td>' +
        '<td>' + String(item.reconciliationNo || '--') + '</td>' +
        '<td>' + String(item.commissionRate ?? '--') + '% / ' + actualFeeAmount(item.commissionAmount) + '</td>' +
        '<td>' + String(item.invoiceStatus || '--') + '</td>' +
        '<td>' + String(item.paymentStatus || '--') + '</td>' +
        '<td><a class="actual-fee-link" href="' + (logisticsUrl || '#') + '">查看</a></td>' +
      '</tr>';
    }).join('');
  }

  function renderActualFees(record) {
    const receivableHost = document.getElementById('actualReceivableFeeHost');
    const payableHost = document.getElementById('actualPayableFeeHost');
    const tableHead = '<div class="actual-fee-table-wrap"><table class="actual-fee-table" aria-label="实际%s费用"><thead><tr><th>费用科目</th><th>结算对象</th><th>税率（%）</th><th>PP/CC</th><th>计费单价</th><th>计费币种</th><th>计费数量</th><th>计量单位</th><th>柜型</th><th>原币金额</th><th>汇率</th><th>本位币金额</th><th>备注</th><th>物流需求单号</th><th>对账单号</th><th>佣金比例/佣金金额</th><th>开票状态</th><th>收付款状态</th><th>操作</th></tr></thead><tbody>%s</tbody></table></div>';
    if (receivableHost) receivableHost.innerHTML = tableHead.replace('%s', '应收').replace('%s', actualFeeRowsMarkup(record?.actualReceivables));
    if (payableHost) payableHost.innerHTML = tableHead.replace('%s', '应付').replace('%s', actualFeeRowsMarkup(record?.actualPayables));
  }

  function summarizeFees(receivables, payables, baseCurrency) {
    const currencies = new Map();
    const totals = [0, 0];
    [receivables, payables].forEach((fees, direction) => {
      if (!Array.isArray(fees)) return;
      fees.forEach((fee) => {
        const currency = String(fee.currency || '未标明币种').trim().toUpperCase();
        const originalAmount = Number(fee.originalAmount ?? Number(fee.unitPrice) * Number(fee.quantity));
        const exchangeRate = Number(fee.exchangeRate || (currency === baseCurrency ? 1 : NaN));
        const localAmount = Number(fee.localAmount ?? originalAmount * exchangeRate);
        if (!currencies.has(currency)) currencies.set(currency, [0, 0]);
        currencies.get(currency)[direction] += Math.round(originalAmount * 100);
        totals[direction] += Math.round(localAmount * 100);
      });
    });
    return { currencies, totals: currencies.size ? totals : null };
  }

  function renderProfitStatistics(record) {
    const body = document.getElementById('orderProfitStatisticsBody');
    if (!body) return;
    const baseCurrency = 'CNY';
    const fees = window.OrderRoutes?.getEstimatedFees?.();
    const estimate = summarizeFees(fees?.receivables, fees?.payables, baseCurrency);
    const actual = summarizeFees(record?.actualReceivables, record?.actualPayables, baseCurrency);
    const status = document.getElementById('orderStatusField')?.textContent.trim();
    if (!estimate.totals && record?.profit && !['创建', '驳回'].includes(status)) {
      // Older orders may only have a converted estimate total.
      estimate.totals = [record.profit.estimatedRevenue, record.profit.estimatedCost].map((value) => {
        const amount = String(value ?? '').replace(/[^\d.-]/g, '');
        return /\d/.test(amount) ? Math.round(Number(amount) * 100) : NaN;
      });
    }

    body.replaceChildren();
    const currencies = Array.from(new Set([...estimate.currencies.keys(), ...actual.currencies.keys()])).sort();
    const addRow = (label, estimateAmounts, actualAmounts) => {
      const row = body.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = label;
      row.appendChild(heading);
      for (const amounts of [estimateAmounts, actualAmounts]) {
        const [receivable, payable] = amounts || [NaN, NaN];
        [receivable, payable, receivable - payable].forEach((amount) => {
          row.insertCell().textContent = Number.isFinite(amount) ? actualFeeAmount(amount / 100) : '—';
        });
      }
      return row;
    };
    currencies.forEach((currency) => addRow(currency, estimate.currencies.get(currency), actual.currencies.get(currency)));
    if (estimate.totals || actual.totals) {
      addRow('折本位币（' + baseCurrency + '）', estimate.totals, actual.totals).classList.add('profit-total-row');
    } else {
      const empty = body.insertRow().insertCell();
      empty.colSpan = 7;
      empty.className = 'profit-empty-cell';
      empty.textContent = '暂无业务预估或实际费用';
    }
  }

  function bindCostProfitTabs(record) {
    const tabs = Array.from(document.querySelectorAll('[data-cost-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-cost-panel]'));
    const activate = (tab) => {
      const key = tab.dataset.costTab;
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('active', active);
        item.tabIndex = active ? 0 : -1;
        item.setAttribute('aria-selected', String(active));
      });
      panels.forEach((panel) => { panel.hidden = panel.dataset.costPanel !== key; });
      if (key === 'profit') renderProfitStatistics(record);
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        const next = {
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        activate(tabs[next]);
        tabs[next].focus();
      });
    });
  }
  function setContractStatus(value) {
    contract.status = value;
    contract.originalAttached = value === '已生效';
    if (!canViewContractInfo()) closeContractDialog();
    else if (!document.getElementById('contractDialog').hidden) renderContractInfo();
    syncStatusActions();
  }

  function updateContractFlow(next, successMessage) {
    if (!saveContract({ ...contract, ...next })) {
      notify('error', '合同同步失败，请重试。');
      return false;
    }
    if (!document.getElementById('contractDialog').hidden) renderContractInfo();
    syncStatusActions();
    notify('success', successMessage);
    return true;
  }

  function approveContract() {
    if (historical || editingVersion || !versions.canApprove() || contract.status !== '待审' || record.status === '已取消') return;
    const automaticReclaim = contract.signMethod === '线下签约' && contract.bodyType === 'manual_upload' && contract.reclaim === 'y';
    const approvals = { ...contract.approvals, issue: approvalEntry('issue', '已通过', '客户订单发起 CRM 合同', contract.approvals?.issue) };
    if (automaticReclaim) {
      updateContractFlow({
        approvals, status: '已生效', signingStatus: '已签署', customerSigning: '已签署',
        originalAttached: true, reclaimStatus: '已回收'
      }, 'CRM 合同审批已通过，已自动完成正本回收。');
    } else {
      updateContractFlow({ approvals, status: '待签约', signingStatus: '待签署', customerSigning: '待签署' },
        'CRM 合同审批已通过，等待签署。');
    }
  }

  function renderContract() {
    document.querySelectorAll('[data-contract-field]').forEach((field) => {
      const rawValue = contract[field.dataset.contractField];
      const value = field.dataset.contractField === 'status' && rawValue === '' ? '' : (rawValue || '—');
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.value = value === '—' ? '' : value;
        field.placeholder = '—';
      } else {
        field.textContent = value;
      }
      field.title = value;
    });
  }

  function deriveArrangementStatus() {
    if (!['待履约', '履约中', '已完结'].includes(record.status) || record.orderConfirmationStatus !== '已确认') return '';
    const totalQuantity = Number(record.orderGoodsQuantity);
    const generatedQuantity = Number(record.generatedLogisticsDemandQuantity);
    if (!Number.isFinite(totalQuantity) || totalQuantity <= 0 || !Number.isFinite(generatedQuantity)) return '';
    if (generatedQuantity <= 0) return '待安排';
    if (generatedQuantity < totalQuantity) return '部分安排';
    return '已安排';
  }

  function syncArrangementStatus() {
    const value = deriveArrangementStatus();
    record.arrangementStatus = value;
    const field = document.querySelector('[data-order-arrangement-status-field]');
    if (field) {
      field.textContent = value;
      field.dataset.status = value;
    }
  }

  function syncStatusActions() {
    syncArrangementStatus();
    const status = record.status || '';
    const pill = document.querySelector('[data-order-status-pill]');
    if (pill) {
      pill.textContent = status || '—';
      pill.dataset.status = status;
    }
    document.body.dataset.orderStatus = status;
    document.body.dataset.contractStatus = contract.status || '';
    const contractOverview = document.getElementById('orderContractOverviewStatus');
    if (contractOverview) {
      contractOverview.textContent = contract.status || '未创建';
      contractOverview.dataset.status = contract.status || '未创建';
    }
    window.syncOrderDocumentActions?.();
  }

  function setOrderStatus(nextStatus) {
    record.status = nextStatus;
    syncStatusActions();
  }

  function renderConfirmationStatus(status) {
    record.orderConfirmationStatus = status;
    const field = document.querySelector('[data-order-confirmation-status-field]');
    if (field) {
      field.hidden = (record.creationType || record.sourceType) !== '客户需求方案';
      const label = `客户协同状态：${status}`;
      field.textContent = label;
      field.setAttribute('aria-label', label);
      field.dataset.status = status;
    }
  }

  function setConfirmationStatus(nextStatus) {
    renderConfirmationStatus(data.customerOrderConfirmationStatus({ status: record.status, orderConfirmationStatus: nextStatus }));
    syncStatusActions();
  }

  function confirmCustomerOrder() {
    if (!guardEditPermission()) return;
    const orderStatus = record.status;
    if (!['待履约', '履约中'].includes(orderStatus)) {
      notify('error', '当前客户订单状态不允许确认，请刷新页面');
      return;
    }
    if (!['', '未确认'].includes(record.orderConfirmationStatus || '')) {
      notify('error', '当前客户协同状态不允许确认，请刷新页面');
      return;
    }
    const referenceCheck = window.OrderRoutes?.validateSubmitReferences?.();
    if (referenceCheck && referenceCheck.valid === false) {
      notify('error', referenceCheck.message || '商品引用校验未通过，请先处理下游单据。');
      return;
    }
    const digits = String(record.no || '').replace(/\D/g, '') || Date.now().toString();
    const linked = canViewContractInfo();
    const signedContract = {
      ...contract, ...(!linked ? window.readOrderContractSettings() : {}),
      no: linked ? contract.no : 'CRM-' + digits, version: linked ? contract.version : 'V1.0',
      status: '已生效', originalAttached: true, reclaim: 'y',
      signingStatus: '已签署', customerSigning: '已签署', reclaimStatus: '已回收',
      sync: { result: '成功', time: contractTime() }
    };
    if (historical || editingVersion || !versions.confirm(record, signedContract)) {
      notify('error', '客户确认结果保存失败，请刷新页面后重试。');
      return;
    }
    const now = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    const confirmUser = controlByLabel('确认人');
    const confirmTime = controlByLabel('确认时间');
    const operator = document.body.dataset.currentUser || '李琪';
    if (confirmUser) confirmUser.value = operator;
    if (confirmTime) confirmTime.value = now;
    Object.assign(contract, signedContract);
    const reclaimControl = document.getElementById('contractReclaim');
    if (reclaimControl) reclaimControl.value = 'y';
    record.contract = contract;
    setConfirmationStatus('已确认');
    renderContract();
    window.syncContractFieldRules();
    syncStatusActions();
    const generateContractButton = document.getElementById('generateCrmContractBtn');
    if (generateContractButton) generateContractButton.hidden = true;
    notify('success', '客户订单已确认；CRM 合同已自动生成并完成正本回收，合同状态已生效。');
  }
  function completeCustomerOrder() {
    if (!guardEditPermission()) return;
    if (record.status === '已完结') return;
    if (!versions.actionAllowed(record, 'complete')) {
      notify('error', '当前客户订单状态不允许完结，请刷新页面');
      return;
    }
    if (versions.locked(record.no)) return notify('error', '当前客户订单存在进行中的修改单，无法完结订单。');
    if (!versions.setStatus(record.no, '已完结')) return notify('error', '完结失败，请重试。');
    setOrderStatus('已完结');
    notify('success', '客户订单已完结；CRM 合同状态不受影响。');
  }

  function cancelOrderCompletion() {
    if (!guardEditPermission()) return;
    if (!versions.actionAllowed(record, 'reopen')) return;
    const status = versions.fulfillmentStatus(record);
    if (!versions.setStatus(record.no, status)) return notify('error', '取消完结失败，请重试。');
    setOrderStatus(status);
    notify('success', '已取消完结，客户订单恢复为「' + data.customerOrderDisplayStatus(record) + '」。');
  }

  function notify(kind, message) {
    if (window.UIState) window.UIState.showFormAlert(scope, kind, message);
  }

  function guardEditPermission() {
    if (window.PrototypeAccess && !window.PrototypeAccess.can('customerOrders.edit')) {
      notify('error', '当前角色没有执行合同状态操作的权限。');
      return false;
    }
    return true;
  }

  let contractDialogReturnFocus = null;

  function contractFileStore(mode, operation) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ct-customer-order-contract-files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('attachments');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction('attachments', mode);
        const action = operation(transaction.objectStore('attachments'));
        transaction.oncomplete = () => { database.close(); resolve(action.result); };
        transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    });
  }

  async function attachmentUrl(attachment) {
    if (attachment.previewText) {
      return URL.createObjectURL(new Blob([attachment.previewText], { type: 'text/plain;charset=utf-8' }));
    }
    if (attachment.fileId) {
      const file = await contractFileStore('readonly', (store) => store.get(attachment.fileId));
      return file ? URL.createObjectURL(file) : '';
    }
    if (!attachment.url || !URL.canParse(attachment.url, location.href)) return '';
    const url = new URL(attachment.url, location.href);
    return ['http:', 'https:', 'file:', 'blob:'].includes(url.protocol) ? url.href : '';
  }

  function storedZip(files) {
    const encoder = new TextEncoder();
    const content = [];
    const directory = [];
    let offset = 0;
    let directorySize = 0;
    files.forEach(({ name, bytes }) => {
      const filename = encoder.encode(name.replace(/[\\/]/g, '_'));
      let checksum = -1;
      for (const byte of bytes) {
        checksum ^= byte;
        for (let bit = 0; bit < 8; bit += 1) checksum = (checksum >>> 1) ^ (0xedb88320 & -(checksum & 1));
      }
      const header = new DataView(new ArrayBuffer(30));
      header.setUint32(0, 0x04034b50, true);
      header.setUint16(4, 20, true);
      header.setUint16(6, 0x0800, true);
      header.setUint16(12, 0x0021, true);
      header.setUint32(14, ~checksum, true);
      header.setUint32(18, bytes.length, true);
      header.setUint32(22, bytes.length, true);
      header.setUint16(26, filename.length, true);
      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      new Uint8Array(entry.buffer).set(new Uint8Array(header.buffer, 4, 26), 6);
      entry.setUint32(42, offset, true);
      content.push(header.buffer, filename, bytes);
      directory.push(entry.buffer, filename);
      offset += header.byteLength + filename.length + bytes.length;
      directorySize += entry.byteLength + filename.length;
    });
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob([...content, ...directory, end.buffer], { type: 'application/zip' });
  }

  function downloadAttachment(url, name) {
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    if (url.startsWith('blob:')) window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function downloadContractAttachments() {
    if (!guardEditPermission() || !contractActions().includes('downloadContractAttachmentsBtn')) return;
    const attachments = contract.attachments || [];
    if (!attachments.length) return notify('info', '当前合同版本暂无可下载附件。');
    const urls = [];
    try {
      for (const attachment of attachments) {
        const url = await attachmentUrl(attachment);
        if (!url) throw new Error('Missing attachment');
        urls.push(url);
      }
      if (attachments.length === 1) return downloadAttachment(urls[0], attachments[0].name);
      const files = await Promise.all(urls.map(async (url, index) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Attachment request failed');
        return { name: attachments[index].name, bytes: new Uint8Array(await response.arrayBuffer()) };
      }));
      const name = [contract.no, contract.version, '合同附件'].filter(Boolean).join('-') + '.zip';
      downloadAttachment(URL.createObjectURL(storedZip(files)), name);
    } catch (_error) {
      notify('error', '合同附件下载失败，请重试。');
    } finally {
      if (attachments.length > 1) urls.filter((url) => url.startsWith('blob:')).forEach((url) => URL.revokeObjectURL(url));
    }
  }

  async function previewContractAttachment(attachment) {
    const preview = window.open('', '_blank');
    if (!preview) {
      notify('error', '浏览器拦截了新标签页，请允许弹窗后重试。');
      return;
    }
    preview.opener = null;
    const previewDocument = preview.document;
    previewDocument.title = attachment.name;
    const heading = previewDocument.createElement('h1');
    heading.textContent = attachment.name;
    const message = previewDocument.createElement('p');
    message.textContent = '正在打开附件预览…';
    previewDocument.body.append(heading, message);
    try {
      const source = await attachmentUrl(attachment);
      if (!source) {
        message.textContent = '该附件在本机不可用。';
        return;
      }
      if (/\.(pdf|png|jpe?g|gif|webp|txt)$/i.test(attachment.name)) {
        preview.location.replace(source);
        if (source.startsWith('blob:')) window.setTimeout(() => URL.revokeObjectURL(source), 30000);
        return;
      }
      message.textContent = '请下载后使用对应应用查看此附件。';
      const download = previewDocument.createElement('a');
      download.href = source;
      download.download = attachment.name;
      download.textContent = '下载附件';
      previewDocument.body.append(download);
      if (source.startsWith('blob:')) preview.addEventListener('pagehide', () => URL.revokeObjectURL(source), { once: true });
    } catch (_error) {
      message.textContent = '读取合同附件失败。';
    }
  }

  async function downloadSingleContractAttachment(attachment) {
    try {
      const source = await attachmentUrl(attachment);
      if (!source) return notify('error', '该附件在本机不可用。');
      downloadAttachment(source, attachment.name);
    } catch (_error) {
      notify('error', '读取合同附件失败。');
    }
  }

  function renderContractAttachments() {
    const list = document.getElementById('contractInfoAttachments');
    const attachments = (Array.isArray(contract.attachments) ? contract.attachments : []).filter((attachment) => attachment?.name);
    if (!attachments.length && contract.originalAttached) {
      attachments.push({
        name: '合同正本（原型示例）.txt',
        previewText: ['合同正本（原型示例）', '客户订单号：' + record.no, 'CRM合同号：' + (contract.no || '—'),
          '合同版本：' + (contract.version || '—')].join('\r\n')
      });
    }
    const rows = attachments.map((attachment) => {
      const item = document.createElement('li');
      const file = document.createElement('span');
      file.className = 'contract-file-name';
      const name = document.createElement('span');
      name.textContent = attachment.name;
      file.append(name);
      if (attachment.size) {
        const size = document.createElement('span');
        size.className = 'contract-file-size';
        size.textContent = attachment.size;
        file.append(size);
      }
      const actions = document.createElement('span');
      actions.className = 'contract-file-actions';
      const available = attachment.fileId || attachment.url || attachment.previewText;
      [
        ['下载', downloadSingleContractAttachment],
        ['预览', previewContractAttachment]
      ].forEach(([label, run]) => {
        const button = document.createElement('button');
        button.className = 'detail-btn';
        button.type = 'button';
        button.textContent = label;
        button.setAttribute('aria-label', label + ' ' + attachment.name);
        button.disabled = !available;
        if (!available) button.title = '附件源文件不可用';
        button.addEventListener('click', () => run(attachment));
        actions.append(button);
      });
      item.append(file, actions);
      return item;
    });
    list.replaceChildren(...rows);
    list.hidden = rows.length === 0;
    document.getElementById('contractInfoAttachmentsEmpty').hidden = !list.hidden;
  }

  function renderContractInfo() {
    document.getElementById('contractInfoOrderNo').textContent = record.no;
    document.getElementById('contractInfoNo').textContent = contract.no || '—';
    document.getElementById('contractInfoVersion').textContent = contract.version || '—';
    document.getElementById('contractInfoStatus').textContent = contract.status;
    window.renderOrderContractSettings(document.getElementById('contractInfoSettings'));
    const signingStatus = { 待签约: '待签署', 签约中: '签署中', 已生效: '已签署' }[contract.status] || '未开始';
    document.getElementById('contractInfoSigningStatus').textContent = contract.signingStatus || signingStatus;
    document.getElementById('contractInfoCustomerSigning').textContent = contract.customerSigning || signingStatus;
    document.getElementById('contractInfoReclaimStatus').textContent = contract.reclaimStatus || (contract.originalAttached ? '已回收' : '—');
    document.getElementById('contractInfoSyncResult').textContent = contract.sync?.result || '暂无同步记录';
    document.getElementById('contractInfoSyncError').textContent = contract.sync?.reason || '—';
    document.getElementById('contractInfoSyncTime').textContent = contract.sync?.time || '—';
    renderApproval('issue', contract.approvals?.issue);
    renderApproval('void', contract.approvals?.void);
    renderContractAttachments();
  }

  function renderApproval(kind, approval) {
    const panel = document.getElementById(kind === 'issue' ? 'contractIssueApproval' : 'contractVoidApproval');
    panel.dataset.approvalNumber = approval?.no || '—';
    if (!panel.hidden) document.getElementById('contractApprovalNumber').textContent = panel.dataset.approvalNumber;
    const issueStatus = { 创建: '未提交', 待审: '审批中' }[contract.status] || '已通过';
    const columns = [
      ['审批人', 'actor'], ['授权人', 'authorizer'], ['代审人', 'proxy'],
      ['审批', 'decision'], ['审批意见', 'opinion'], ['补充意见', 'notes']
    ];
    const entries = (approval?.history || []).slice().sort((one, other) => String(other.time || '').localeCompare(one.time || ''));
    const decisions = { 已通过: '同意', 已驳回: '驳回', 审批中: '待审批' };
    const rows = approval?.records || entries.filter(({ status }) => Object.hasOwn(decisions, status)).map((entry) => ({
      ...entry, decision: entry.decision || decisions[entry.status]
    }));
    const wrap = document.createElement('div');
    wrap.className = 'contract-approval-table-wrap';
    wrap.tabIndex = 0;
    const table = document.createElement('table');
    table.className = 'contract-approval-table';
    table.setAttribute('aria-label', kind === 'issue' ? '发起合同审批明细' : '合同作废审批明细');
    const header = table.createTHead().insertRow();
    columns.forEach(([label]) => {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      header.append(cell);
    });
    const body = table.createTBody();
    rows.forEach((data) => {
      const row = body.insertRow();
      columns.forEach(([, key]) => { row.insertCell().textContent = data[key] || '—'; });
    });
    if (!rows.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = columns.length;
      cell.className = 'contract-approval-empty';
      cell.textContent = '暂无审批明细';
    }
    wrap.append(table);

    const detail = document.createElement('div');
    detail.className = 'contract-approval-detail';
    const content = document.createElement('div');
    const contentTitle = document.createElement('h4');
    contentTitle.textContent = '审批内容';
    const fields = document.createElement('dl');
    fields.className = 'contract-approval-content';
    [
      ['来源单据号', record.no], ['审批类型', kind === 'issue' ? '发起合同' : '合同作废'],
      ['审批进度', approval?.status || (kind === 'issue' ? issueStatus : '未发起')],
      ['CRM合同号', contract.no || '—'], ['合同版本', contract.version || '—'],
      ['说明', approval?.content || (kind === 'issue' ? '客户订单发起 CRM 合同' : '—')]
    ].forEach(([label, text]) => {
      const field = document.createElement('div');
      const title = document.createElement('dt');
      const value = document.createElement('dd');
      title.textContent = label;
      value.textContent = text;
      field.append(title, value);
      fields.append(field);
    });
    content.append(contentTitle, fields);
    const historyPane = document.createElement('div');
    const history = document.createElement('ul');
    history.className = 'contract-approval-log';
    history.setAttribute('aria-label', '历史审批情况（时间倒序）');
    entries.forEach(({ time, status, actor, proxy, opinion, notes }) => {
      const entry = document.createElement('li');
      entry.textContent = [actor, status, time, proxy && proxy + '代审', opinion, notes].filter(Boolean).join(' · ');
      history.append(entry);
    });
    const title = document.createElement('h4');
    title.textContent = '历史审批情况';
    title.className = 'contract-approval-history-title';
    const empty = document.createElement('p');
    empty.className = 'contract-files-empty';
    empty.textContent = '暂无历史审批记录';
    historyPane.append(title, entries.length ? history : empty);
    detail.append(content, historyPane);
    panel.replaceChildren(wrap, detail);
  }

  function selectApprovalTab(tab) {
    document.querySelectorAll('#contractDialog [role="tab"]').forEach((candidate) => {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(candidate.getAttribute('aria-controls'));
      panel.hidden = !selected;
      if (selected) document.getElementById('contractApprovalNumber').textContent = panel.dataset.approvalNumber || '—';
    });
  }

  function openContractDialog() {
    const dialog = document.getElementById('contractDialog');
    if (!canViewContractInfo() || !dialog.hidden) return;
    contractDialogReturnFocus = document.getElementById('detailMoreToggle');
    selectApprovalTab(document.getElementById('contractIssueTab'));
    renderContractInfo();
    dialog.hidden = false;
    document.body.classList.add('contract-modal-open');
    window.setTimeout(() => document.getElementById('contractDialogClose')?.focus(), 0);
  }

  function closeContractDialog() {
    const dialog = document.getElementById('contractDialog');
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    document.body.classList.remove('contract-modal-open');
    if (contractDialogReturnFocus && typeof contractDialogReturnFocus.focus === 'function') contractDialogReturnFocus.focus();
  }

  let generateContractDialogReturnFocus = null;
  let generatingContract = false;
  const generateForm = document.getElementById('generateContractForm');
  const generateFields = generateForm.elements;
  const manualSource = (record.creationType || record.sourceType) === '手动创建';
  const signMethods = { elb: 'E建签签约', offline: '线下签约' };
  const demoContactPhones = { 鲤鱼旗: '13800000000', 梁露: '0592-259-2236' };
  const courtOptions = {
    法院: ['厦门市思明区人民法院', '厦门市中级人民法院'],
    商事仲裁: ['厦门仲裁委员会', '中国海事仲裁委员会']
  };

  function applyGenerateContractRules() {
    const creating = generateFields.createContract.value === 'y';
    const offline = generateFields.signMethod.value === 'offline';
    const manual = generateFields.bodyType.value === 'manual_upload';
    const dependent = document.getElementById('generateContractDependent');
    dependent.hidden = !creating;
    const rules = {
      creating, offline, offlineManual: offline && manual, manual,
      elb: generateFields.signMethod.value === 'elb',
      court: Object.hasOwn(courtOptions, generateFields.jurisdiction.value)
    };
    generateForm.querySelectorAll('[data-generate-when]').forEach((node) => {
      node.hidden = !creating || !rules[node.dataset.generateWhen];
    });
    generateForm.querySelectorAll('input, select').forEach((control) => {
      const inherited = !manualSource && ['createContract', 'bodyType', 'signMethod'].includes(control.name);
      control.disabled = inherited || Boolean(control.closest('[hidden]')?.closest('form'));
      if (control.disabled) window.UIState.clearFieldState(control);
    });
    generateFields.signDateTop.required = offline && manual;
    document.getElementById('generateContractSignDateRequired').hidden = !generateFields.signDateTop.required;
    document.getElementById('generateContractFileLabel').textContent = offline ? '合同正本附件上传' : '合同附件上传';
    document.getElementById('generateContractCourtOptions').replaceChildren(
      ...(courtOptions[generateFields.jurisdiction.value] || []).map((name) => new Option(name))
    );
  }

  function syncGenerateContractPreview() {
    generateForm.reset();
    window.UIState.clearFormAlert(generateForm);
    generateForm.querySelectorAll('[aria-invalid="true"]').forEach(window.UIState.clearFieldState);
    const source = { ...window.readOrderContractSettings(), ...record.contract };
    generateFields.createContract.value = manualSource ? 'n' : source.createContract || 'y';
    generateFields.bodyType.value = manualSource ? 'manual_upload' : source.bodyType || 'system_auto_generate';
    generateFields.signMethod.value = manualSource ? 'offline' : Object.keys(signMethods).find((key) => signMethods[key] === source.signMethod) || '';
    generateFields.reclaim.value = 'y';
    generateFields.signDateTop.value = source.signDateTop || '';
    const staff = [...new Set([record.sales, ...Array.from(controlByLabel('业务员')?.options || [], (option) => option.value)].filter(Boolean))];
    document.getElementById('generateContractContactOptions').replaceChildren(...staff.map((name) => new Option(name)));
    generateFields.ourSigner.replaceChildren(new Option('请选择', ''), ...staff.map((name) => new Option(name)));
    generateFields.principalName.value = record.sales || '';
    generateFields.principalPhone.value = demoContactPhones[record.sales] || record.contract?.principalPhone || '';
    generateFields.principalAddress.value = record.contract?.principalAddress || '';
    generateFields.principalEmail.value = record.contract?.principalEmail || '';
    generateFields.ourCompany.value = record.ourCompany || controlByLabel('我方公司')?.value || '';
    document.getElementById('generateContractOrderNo').textContent = record.no;
  }

  function openGenerateContractDialog() {
    const dialog = document.getElementById('generateContractDialog');
    if (!canStartContract() || !guardEditPermission()) return;
    generateContractDialogReturnFocus = document.activeElement;
    syncGenerateContractPreview();
    dialog.hidden = false;
    applyGenerateContractRules();
    document.body.classList.add('contract-modal-open');
    window.setTimeout(() => document.getElementById('generateContractDialogClose')?.focus(), 0);
  }

  function closeGenerateContractDialog() {
    const dialog = document.getElementById('generateContractDialog');
    if (generatingContract || dialog.hidden) return;
    dialog.hidden = true;
    document.body.classList.remove('contract-modal-open');
    if (generateContractDialogReturnFocus && typeof generateContractDialogReturnFocus.focus === 'function') generateContractDialogReturnFocus.focus();
  }

  async function generateCrmContract(event) {
    event.preventDefault();
    if (generatingContract || !canStartContract() || !guardEditPermission()) return;
    window.UIState.clearFormAlert(generateForm);
    if (generateFields.createContract.value === 'n') {
      closeGenerateContractDialog();
      notify('info', '已选择不生成 CRM 合同，客户订单状态保持不变。');
      return;
    }
    const validation = window.UIState.validateRequired(generateForm);
    const email = generateFields.principalEmail;
    if (email.value && (email.validity.typeMismatch || !email.value.split('@')[1]?.includes('.'))) {
      window.UIState.setFieldState(email, 'invalid', '请输入正确的邮箱！');
      if (validation.valid) email.focus();
      return;
    }
    if (!validation.valid) return;
    for (const [field, message] of [
      [generateFields.principalName, '请选择人员信息中的我方联系人。'],
      [generateFields.court, '请选择对应的法院或商事仲裁机构。']
    ]) {
      if (!field.disabled && !Array.from(field.list.options).some((option) => option.value === field.value)) {
        window.UIState.setFieldState(field, 'invalid', message);
        field.focus();
        return;
      }
    }
    const bodyType = generateFields.bodyType.value;
    const signMethod = signMethods[generateFields.signMethod.value];
    if (!bodyType || !signMethod) {
      window.UIState.showFormAlert(generateForm, 'error', '来源单据缺少有效的合同正文类型或签约方式。');
      return;
    }
    const file = generateFields.attachment.disabled ? null : generateFields.attachment.files[0];
    if (file && (!/\.(docx?|pdf|png|jpe?g|xlsx?)$/i.test(file.name) || file.size > 20 * 1024 * 1024)) {
      window.UIState.setFieldState(generateFields.attachment, 'invalid', '请选择支持的文件类型，单个文件不得超过 20 MB。');
      generateFields.attachment.focus();
      return;
    }
    const values = Object.fromEntries(new FormData(generateForm));
    delete values.attachment;
    const button = document.getElementById('generateContractDialogConfirm');
    generatingContract = true;
    window.UIState.setButtonLoading(button, true, '处理中');
    let saved = false;
    let fileId;
    try {
      if (file) {
        fileId = record.no + ':' + Date.now();
        await contractFileStore('readwrite', (store) => store.put(file, fileId));
      }
      saved = saveContract({
        ...contract, ...values, bodyType, signMethod, createContract: 'y',
        ourCompany: generateFields.ourCompany.value,
        no: 'CRM-' + record.no.replace(/^FCO/, ''), version: 'V1.0', status: '待审', originalAttached: false,
        approvals: { issue: approvalEntry('issue', '审批中', '客户订单发起 CRM 合同') },
        attachments: file ? [{ fileId, name: file.name, size: Math.max(1, Math.ceil(file.size / 1024)) + ' KB' }] : []
      });
    } catch (_error) {
      saved = false;
    } finally {
      generatingContract = false;
      window.UIState.setButtonLoading(button, false);
    }
    if (!saved) {
      if (fileId) contractFileStore('readwrite', (store) => store.delete(fileId)).catch(() => {});
      window.UIState.showFormAlert(generateForm, 'error', '发起 CRM 合同失败。表单已保留，请重试。');
      return;
    }
    window.syncContractFieldRules();
    closeGenerateContractDialog();
    syncStatusActions();
    notify('success', 'CRM 合同已发起，等待审批。');
  }

  function applyRecord() {
    setTitle(planForm ? '客户需求方案' : historical ? '客户订单历史版本' : editingVersion ? '客户订单修改单' : '客户订单详情');
    Object.entries(record.formFields || {}).forEach(([label, value]) => setControl(label, value));
    document.body.dataset.orderNo = record.no;
    document.body.dataset.viewMode = 'detail';
    setControl('业务员', record.sales);
    setControl('部门', record.department);
    setControl('公司', record.company);
    setControl('客户', record.customer);
    setControl('客户结算抬头', record.settlementHeader ?? record.customer);
    if (!Object.hasOwn(record.formFields || {}, '我方公司')) setControl('我方公司', record.ourCompany);
    setControl('客户类型', record.customerType);
    setControl('内部客户所属经营单位', record.principalOrg);
    setControl('核算组', record.accountingGroup);
    setControl('经营单位', record.businessUnit);
    setControl('客户联系人', record.contact);
    setControl('客户联系人电话', record.phone);
    setControl('客户联系人邮箱', record.email);
    setControl('业务类型', record.businessType);
    setControl('业务日期', record.businessDate);
    setControl('关联物流项目', record.projectNo);
    setControl('贸易条款', record.tradeTerm);
    setControl('运输类型', record.transportType);
    setControl('车辆箱型要求', record.loadType);
    setControl('计划运输日期', record.businessDate);
    setControl('订单备注', record.remark);

    const statusField = Array.from(scope.querySelectorAll('.field')).find((field) => {
      const label = field.querySelector('.field-label');
      return label && label.textContent.trim().startsWith('订单状态');
    });
    if (statusField) {
      const pill = statusField.querySelector('[data-order-status-field]');
      if (pill) {
        pill.textContent = record.status || '—';
        pill.dataset.status = record.status || '';
        pill.dataset.orderStatusPill = '';
      }
    }
    renderConfirmationStatus(data.customerOrderConfirmationStatus(statusOverride && !historical && !editingVersion ? { status: record.status } : record));
    document.getElementById('orderPausedNotice').hidden = !record.isPaused;
    const overviewNumber = document.getElementById('orderOverviewNumber');
    if (overviewNumber) {
      overviewNumber.textContent = record.no ? '(' + record.no + ')' : '';
      overviewNumber.hidden = !record.no;
    }
    const overviewCustomer = document.getElementById('orderOverviewCustomer');
    if (overviewCustomer) overviewCustomer.textContent = record.customer || '—';
    renderConsignments(record.consignments);
    renderServiceScope(record.serviceScope);
    renderActualFees(record);
    setControl('版本号', record.orderVersion || '1.0');
    setControl('当前版本生效时间', record.effectiveAt || '');
    setControl('创建人', record.creator);
    setControl('创建时间', record.createdAt);
    setControl('修改人', record.modifier || record.creator);
    setControl('修改时间', record.modifiedAt || record.createdAt);
    setControl('订单创建类型', record.creationType);
    setControl('创建来源单号', record.creationSourceNo || '');
    setControl('来源类型', record.versionSourceType);
    setControl('来源单号', record.versionSourceNo || '');
    const planField = document.getElementById('sourceDemandPlanField');
    const bookingField = document.getElementById('bookingSourceNoField');
    planField.hidden = !record.sourcePlanNo || Boolean(planForm);
    bookingField.hidden = !record.bookingSourceNo;
    if (record.sourcePlanNo && !planForm) {
      const link = document.getElementById('sourceDemandPlanLink');
      const query = new URLSearchParams({ no: record.demandNo, plan: record.sourcePlanNo, action: 'plans' });
      if (window.self !== window.top) query.set('embed', '1');
      link.href = 'customer-demand-detail-v3-prototype.html?' + query;
      link.textContent = record.sourcePlanNo + ' · ' + record.sourcePlanVersion;
    }
    if (record.bookingSourceNo) setControl('股份订舱单号', record.bookingSourceNo);
    if (historical || editingVersion) {
      const number = document.getElementById('orderOverviewNumber');
      if (number) number.textContent = '(' + record.no + ' V' + record.orderVersion + ')';
    }
    syncNewVersionIndicator();
    renderContract();
    syncStatusActions();
  }

  function draftPayload() {
    const fields = {};
    controls().forEach((control) => {
      const label = control.getAttribute('aria-label');
      if (label) fields[label] = control.value;
    });
    const consignments = consignmentInput
      ? (consignmentInput.value.trim() ? [consignmentInput.value.trim()] : [])
      : (chips ? Array.from(chips.querySelectorAll('.consignment-chip')).map((chip) => chip.dataset.value) : []);
    const selectedValues = (name) => Array.from(document.querySelectorAll('input[name="' + name + '"]:checked')).map((input) => input.value);
    const emailRecipients = Array.from(document.querySelectorAll('#orderEmailRecipientList [data-order-email-recipient]')).map((chip) => ({
      name: chip.dataset.recipientName || '',
      email: chip.dataset.recipientEmail || ''
    }));
    return {
      orderNo,
      fields,
      consignments,
      serviceScope: selectedValues('orderServiceScope'),
      transportType: selectedValues('orderTransportType'),
      shippingCategory: selectedValues('orderShippingCategory'),
      emailRecipients
    };
  }

  function saveDraftSoon() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = window.setTimeout(() => data.saveDraft(orderNo, draftPayload()), 60);
  }

  function applyDraft(draft) {
    if (!draft) return false;
    window.__restoredOrderDraft = draft;
    const systemLabels = ['版本号', '订单创建类型', '创建来源单号', '来源类型', '来源单号'];
    Object.entries(draft.fields || {}).forEach(([label, value]) => {
      if (!systemLabels.includes(label)) setControl(label, value);
    });
    if (Array.isArray(draft.consignments)) renderConsignments(draft.consignments);
    if (Array.isArray(draft.serviceScope)) renderServiceScope(draft.serviceScope);
    return true;
  }

  applyRecord();
  if (planForm) {
    for (const field of document.querySelectorAll('#contractSettingsSection [data-contract-setting]')) {
      const value = record.contract?.[field.dataset.contractSetting];
      if (value == null) continue;
      const option = Array.from(field.options || []).find((item) => item.value === value || item.textContent.trim() === value);
      field.value = option?.value ?? value;
    }
  }
  const restoredDraft = !planForm && !historical && !editingVersion && !demandOrder &&
    record.orderVersion === '1.0' && ['创建', '驳回'].includes(record.status) && applyDraft(data.readDraft(orderNo));
  if (record.routeState) {
    window.__orderVersionRouteState = record.routeState;
    const input = document.getElementById('orderRoutesData');
    if (input && !restoredDraft) input.value = JSON.stringify(record.routeState);
  }
  const viewContractInfoBtn = document.getElementById('viewContractInfoBtn');
  const initiateSignBtn = document.getElementById('initiateSignBtn');
  const cancelOrderBtn = document.getElementById('cancelOrderBtn');
  const withdrawSignBtn = document.getElementById('withdrawSignBtn');
  const reclaimOriginalBtn = document.getElementById('reclaimOriginalBtn');
  const reclaimDialog = document.getElementById('reclaimContractDialog');
  const signDialog = document.getElementById('contractSignDialog');
  const generateCrmContractBtn = document.getElementById('generateCrmContractBtn');
  const contractDialog = document.getElementById('contractDialog');
  const generateContractDialog = document.getElementById('generateContractDialog');

  viewContractInfoBtn?.addEventListener('click', openContractDialog);
  document.getElementById('contractDialogClose')?.addEventListener('click', closeContractDialog);
  document.getElementById('contractDialogDone')?.addEventListener('click', closeContractDialog);
  generateCrmContractBtn?.addEventListener('click', openGenerateContractDialog);
  document.getElementById('generateContractDialogClose')?.addEventListener('click', closeGenerateContractDialog);
  document.getElementById('generateContractDialogCancel')?.addEventListener('click', closeGenerateContractDialog);
  generateForm.addEventListener('submit', generateCrmContract);
  generateForm.addEventListener('change', (event) => {
    const field = event.target;
    if (field.name === 'principalName') generateFields.principalPhone.value = demoContactPhones[field.value] || (field.value === record.sales ? record.contract?.principalPhone || '' : '');
    if (field.name === 'jurisdiction') generateFields.court.value = '';
    if (['createContract', 'bodyType', 'signMethod', 'jurisdiction'].includes(field.name)) applyGenerateContractRules();
  });
  generateForm.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') === 'true') window.UIState.clearFieldState(target);
  });
  generateContractDialog?.addEventListener('click', (event) => {
    if (event.target === generateContractDialog) closeGenerateContractDialog();
  });
  contractDialog?.addEventListener('click', (event) => {
    if (event.target === contractDialog) closeContractDialog();
  });
  contractDialog.querySelectorAll('[role="tab"]').forEach((tab) => {
    tab.addEventListener('click', () => selectApprovalTab(tab));
    tab.addEventListener('keydown', (event) => {
      const first = document.getElementById('contractIssueTab');
      const last = document.getElementById('contractVoidTab');
      const next = { Home: first, End: last, ArrowLeft: tab === first ? last : first, ArrowRight: tab === first ? last : first }[event.key];
      if (!next) return;
      event.preventDefault();
      selectApprovalTab(next);
      next.focus();
    });
  });
  [contractDialog, generateContractDialog].forEach((dialog) => dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(dialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]'))
      .filter((element) => element.tabIndex >= 0 && element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (!contractDialog.hidden || !generateContractDialog.hidden) {
      event.preventDefault();
      closeContractDialog();
      closeGenerateContractDialog();
    }
  });

  document.getElementById('viewNewVersionBtn')?.addEventListener('click', (event) => {
    window.CustomerOrderNewVersion.open(record, event.currentTarget);
  });
  initiateSignBtn?.addEventListener('click', () => {
    if (!guardEditPermission() || !contractActions().includes('initiateSignBtn')) return;
    if (contract.signMethod === 'E建签签约' && contract.customerSignUrl && URL.canParse(contract.customerSignUrl)) {
      const url = new URL(contract.customerSignUrl);
      if (url.protocol === 'https:') {
        window.open(url.href, '_blank', 'noopener,noreferrer');
        return;
      }
    }
    const online = contract.signMethod === 'E建签签约';
    document.getElementById('contractSignTitle').textContent = online ? '客户 E建签签署' : '线下签署';
    document.getElementById('contractSignSummary').textContent = contractReference();
    document.getElementById('contractSignInstructions').textContent = online ? '模拟客户从 E建签发起签署。' : '确认该合同已进入线下签署。';
    signDialog.returnValue = '';
    signDialog.showModal();
  });
  signDialog.addEventListener('close', () => {
    if (signDialog.returnValue !== 'confirm' || !guardEditPermission() || !contractActions().includes('initiateSignBtn')) return;
    updateContractFlow({ status: '签约中', signingStatus: '签署中', customerSigning: '签署中' }, '签署已发起，合同进入签约中。');
  });
  cancelOrderBtn?.addEventListener('click', () => {
    if (!guardEditPermission()) return;
    if (!versions.actionAllowed(record, 'cancel')) {
      notify('error', '当前客户订单状态不允许取消');
      return;
    }
    if (versions.locked(record.no)) return notify('error', '当前客户订单存在进行中的修改单，无法取消订单。');
    const hasContract = canViewContractInfo();
    if (!window.confirm(hasContract ? '取消订单后将发起合同作废审批。确定取消吗？' : '确定取消该客户订单吗？')) return;
    const canceled = hasContract
      ? saveContract({ ...contract, approvals: { ...contract.approvals, void: approvalEntry('void', '审批中', '客户订单取消，发起合同作废') } }, '已取消')
      : versions.setStatus(record.no, '已取消');
    if (!canceled) return notify('error', '取消订单失败，请重试。');
    setOrderStatus('已取消');
    notify('success', hasContract ? '客户订单已取消，合同作废已提交审批。' : '客户订单已取消。');
  });
  withdrawSignBtn?.addEventListener('click', () => {
    if (!guardEditPermission() || !contractActions().includes('withdrawSignBtn')) return;
    if (!window.confirm('撤销签署后合同将回到“待签约”状态，确定撤销吗？')) return;
    updateContractFlow({
      status: '待签约', signingStatus: '待签署', customerSigning: '待签署', originalAttached: false
    }, '已撤销签署，合同状态已回到待签约。');
  });
  document.getElementById('downloadContractAttachmentsBtn').addEventListener('click', downloadContractAttachments);
  reclaimOriginalBtn?.addEventListener('click', () => {
    if (!guardEditPermission() || !contractActions().includes('reclaimOriginalBtn')) return;
    document.getElementById('reclaimContractSummary').textContent = contractReference();
    reclaimDialog.returnValue = '';
    reclaimDialog.showModal();
  });
  reclaimDialog.addEventListener('close', () => {
    if (reclaimDialog.returnValue !== 'confirm' || !guardEditPermission() || !contractActions().includes('reclaimOriginalBtn')) return;
    updateContractFlow({
      status: '已生效', signingStatus: '已签署', customerSigning: '已签署', originalAttached: true, reclaimStatus: '已回收'
    }, '正本已回收，合同状态已更新为已生效。');
  });

  window.OrderDetailPage = {
    no: orderNo,
    record,
    historical,
    editingVersion,
    contract,
    draftKey: data.STORAGE.draftPrefix + orderNo,
    isDirty: () => Boolean(dirtyIndicator && !dirtyIndicator.hidden),
    openContractDialog,
    closeContractDialog,
    canViewContractInfo,
    contractActions,
    approveContract,
    setStatus: setOrderStatus,
    setContractStatus,
    renderContract,
    openGenerateContractDialog,
    closeGenerateContractDialog,
    setConfirmationStatus,
    confirmOrder: confirmCustomerOrder,
    completeOrder: completeCustomerOrder,
    cancelComplete: cancelOrderCompletion
  };

  bindCostProfitTabs(record);
  if (!planForm && !historical && !editingVersion && ['创建', '驳回'].includes(record.status)) {
    ['input', 'change', 'click', 'keyup'].forEach((event) => scope.addEventListener(event, saveDraftSoon));
  }

  if (dirtyIndicator) {
    new MutationObserver(() => {
      if (dirtyIndicator.hidden) data.clearDraft(orderNo);
    }).observe(dirtyIndicator, { attributes: true, attributeFilter: ['hidden'] });
  }

  const backButton = document.getElementById('backToListBtn');
  if (backButton) {
    backButton.addEventListener('click', (event) => {
      if (!dirtyIndicator || dirtyIndicator.hidden) return;
      if (!window.confirm('当前订单有未保存修改，确定离开吗？')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }

  window.addEventListener('beforeunload', (event) => {
    if (window.__leavingOrderVersion || !dirtyIndicator || dirtyIndicator.hidden) return;
    event.preventDefault();
    event.returnValue = '';
  });

  if (restoredDraft) {
    scope.dataset.dirty = 'true';
    if (dirtyIndicator) dirtyIndicator.hidden = false;
    window.setTimeout(() => scope.dispatchEvent(new Event('input', { bubbles: true })), 0);
  }
})();










