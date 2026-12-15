(function () {
  'use strict';

  const prefix = 'ct:customerOrderVersions:';
  const manualOrdersKey = 'ct:manualCustomerOrderNos';
  const data = window.PrototypeData;
  const pendingStatuses = ['创建', '驳回', '待审核'];
  const fulfillmentStatuses = ['待履约', '履约中'];
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const time = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const actor = () => document.body.dataset.currentUser || '鲤鱼旗';
  const canMaintain = () => !window.PrototypeAccess || window.PrototypeAccess.can('customerOrders.maintainVersion');
  const canSubmit = () => !window.PrototypeAccess || window.PrototypeAccess.can('customerOrders.submit');
  const canApprove = () => !window.PrototypeAccess || window.PrototypeAccess.can('customerOrders.approve');
  const permitted = (status) => fulfillmentStatuses.includes(status);
  const fieldsToKeep = ['业务员', '部门', '核算组', '公司', '经营单位'];
  const normalizeSource = (source) => ({
    '客户需求单': '客户需求方案', '外部系统': 'SSP', '外系统接入': 'SSP'
  }[source] || source);

  function actionAllowed(record, action) {
    if (!record || record.isPaused) return false;
    const source = normalizeSource(record.versionSourceType || record.creationType || record.sourceType);
    if (action === 'cancel') {
      return permitted(record.status) && (source === '手动创建' ||
        (source === '客户需求方案' && data.customerOrderConfirmationStatus(record) === '未确认'));
    }
    if (source !== '手动创建') return false;
    if (action === 'remove') return String(record.orderVersion || '1.0') === '1.0' && ['创建', '驳回'].includes(record.status);
    if (action === 'revoke') return ['创建', '驳回'].includes(record.status);
    if (action === 'reopen') return record.status === '已完结';
    return permitted(record.status);
  }

  function original(no) {
    const source = data.resolveCustomerOrder(no);
    if (!source) return null;
    const record = copy(source);
    record.orderVersion = record.activeVersion || (record.hasNewVersion ? '1.0' : record.orderVersion || '1.0');
    record.creationType = record.creationType || ({ '外部系统': 'SSP', '外系统接入': 'SSP' }[record.sourceType]) || record.sourceType || '手动创建';
    record.creationSourceNo = record.creationType === '手动创建' ? '' : record.creationSourceNo || record.sourceNo || '';
    record.versionSourceType = normalizeSource(record.versionSourceType || record.creationType);
    record.versionSourceNo = record.creationSourceNo;
    record.creator = record.creator || record.sales || actor();
    record.createdAt = record.createdAt || '2026-12-01 09:10';
    record.effectiveAt = pendingStatuses.includes(record.status) ? '' : record.effectiveAt || record.createdAt;
    return record;
  }

  function read(no) {
    try {
      const stored = localStorage.getItem(prefix + no);
      if (stored) {
        const state = JSON.parse(stored);
        if (state.deleted) return null;
        const versions = [state.active, state.pending?.record, ...(state.history || [])].filter(Boolean);
        versions.forEach((record) => {
          record.versionSourceType = normalizeSource(record.versionSourceType || record.creationType || record.sourceType);
        });
        return state;
      }
    } catch (_error) {}
    const active = original(no);
    if (!active) return null;
    const state = { active, pending: null, history: [], lastNumber: parseInt(active.orderVersion, 10) || 1 };
    if (!active.hasNewVersion) return state;
    if (no === data.fullComparisonOrderNo) {
      const record = data.buildFullComparisonOrder(true);
      state.pending = { record };
      state.lastNumber = parseInt(record.orderVersion, 10);
      return state;
    }
    const record = copy(active);
    const route = record.routeState.routes[0];
    const item = route.items[0];
    const reduced = no.endsWith('017');
    Object.assign(record, {
      orderVersion: active.newVersion, status: '创建', versionSourceType: 'SSP',
      versionSourceNo: 'SSP-' + no, submittedAt: reduced ? '2026-12-01 14:40' : '2026-12-01 14:30',
      creator: 'SSP', createdAt: reduced ? '2026-12-01 14:40' : '2026-12-01 14:30', effectiveAt: '',
      contact: '李娟', email: 'LJ@chinacnd.com', destination: 'Port Klang'
    });
    Object.assign(route, {
      destinationPort: record.destination, dischargeTerms: 'LINER TERMS', commissionRate: 12,
      mailRecipients: [{ name: record.contact, email: record.email }]
    });
    Object.assign(item, { standardQty: reduced ? 20 : 100, grossWeight: reduced ? 20 : 100 });
    item.goodsValueAmount = item.standardQty * item.goodsValueUnitPrice;
    if (no.endsWith('016')) {
      route.items = route.items.filter((entry) => entry.id !== 'P0');
      route.items.push({
        ...item, id: 'P2', sourceProductId: 'P2', name: '镀锌卷板', description: '镀锌卷板',
        englishName: 'Galvanized Steel Coil', standardQty: 20, grossWeight: 20, goodsValueAmount: 10900
      });
      record.sales = '庄巧玲';
      record.routeState.estimatedReceivables[0].quantity = 120;
      record.routeState.estimatedReceivables[0].originalAmount = 12000;
      record.routeState.estimatedReceivables[0].localAmount = 12000;
      record.routeState.estimatedPayables.push({
        ...record.routeState.estimatedPayables[0], id: 'payable-port', feeItem: '港杂费',
        unitPrice: 15, quantity: 20, originalAmount: 300, localAmount: 300
      });
      if (record.contract) record.contract.counterpartyEmail = record.email;
    }
    state.pending = { record };
    state.lastNumber = parseInt(record.orderVersion, 10);
    return state;
  }

  function write(state) {
    const no = state.active.no;
    try {
      localStorage.setItem(prefix + no, JSON.stringify(state));
    } catch (_error) {
      return false;
    }
    window.dispatchEvent(new CustomEvent('customer-order-version-change', { detail: no }));
    return true;
  }

  function itemRows(record) {
    return (record.routeState?.routes || []).flatMap((route, index) =>
      (route.items || []).map((item) => ({
        item, routeId: route.id, key: route.id + ':' + item.id,
        service: route.no || route.code || '服务要求 ' + (index + 1)
      }))
    );
  }

  function validate(active, candidate) {
    const next = new Map(itemRows(candidate).map((row) => [row.key, row.item]));
    const errors = [];
    for (const { key, item, service } of itemRows(active)) {
      const occupied = Math.max(0, Number(item.logisticsDemandRefQty || 0), Number(item.demandReferencedQty || 0), Number(item.arrangedQty || 0));
      if (!occupied) continue;
      const names = item.logisticsDemandNos?.join('、') || item.logisticsDemandNo || '关联物流需求单';
      const current = next.get(key);
      if (!current) errors.push(service + '的商品「' + item.name + '」仍被「' + names + '」引用，无法删除。');
      else if (Number(current.standardQty ?? current.count ?? 0) < occupied) {
        errors.push(service + '的商品「' + item.name + '」超量安排，已占用 ' + occupied + (item.standardUnit || '') + '（' + names + '）。');
      }
    }
    return errors.join(' ');
  }

  function breakbulkIssue(route, source) {
    if (route.type !== '水运' || route.shipmentCategory !== '件杂') return null;
    const required = { isCqd: '是否CQD', containsLashing: '是否含绑' };
    if (source === '客户需求方案') {
      const field = Object.keys(required).find((key) => String(route[key] ?? '').trim() === '');
      if (field) return { field, message: '请补充' + required[field] + '。' };
    }
    const { laycanStart, laycanEnd } = route;
    if (source !== '客户需求方案' && !laycanStart && !laycanEnd) return null;
    if (!laycanStart || !laycanEnd) {
      return { field: laycanStart ? 'laycanEnd' : 'laycanStart', message: '请填写完整的 laycan 日期区间。' };
    }
    if (laycanStart > laycanEnd) return { field: 'laycanEnd', message: 'laycan 结束日期须等于或晚于开始日期。' };
    return null;
  }

  function validateSubmission(active, record) {
    if (record.creationType === '客户需求方案' && !String(record.ourCompany || record.formFields?.['我方公司'] || '').trim()) {
      return '请选择我方公司。';
    }
    const referenceError = validate(active, record);
    if (referenceError) return referenceError;
    const scopes = record.serviceScope || [];
    if (!scopes.length) return '请至少选择一项服务范围。';
    const { routes = [], serviceRequirements = {} } = record.routeState || {};
    const requirements = { 运输: routes, ...serviceRequirements };
    const missing = scopes.find((scope) => !requirements[scope === '报关清关' ? '报关' : scope]?.length);
    if (missing) return '请至少添加一条' + missing + '服务要求后再提交。';
    if (record.formFields?.['是否指定运输方式'] !== '否') {
      for (const [index, route] of routes.entries()) {
        if (!route.type || !route.shipmentCategory) return '请选择线路 ' + (index + 1) + '的运输类型和装运类别。';
        const issue = breakbulkIssue(route, record.versionSourceType);
        if (issue) return '线路 ' + (index + 1) + ' · ' + issue.message;
      }
    }
    const missingFields = record.missingRequiredFields || [];
    return missingFields.length ? '请补充必填项：' + [...new Set(missingFields)].join('、') + '。' : '';
  }

  function info(no) {
    if (!no) return {};
    const state = read(no);
    if (!state) return {};
    const pending = state.pending?.record;
    return {
      active: state.active,
      pending: pending && (state.pending.inheritContract ? { ...pending, contract: state.active.contract } : pending),
      history: state.history
    };
  }

  function comparison(no) {
    const { active, pending } = info(no);
    return (active?.effectiveAt || pending?.versionSourceType === 'SSP') && pendingStatuses.includes(pending?.status) ? { active, pending } : null;
  }

  function maintainError(state) {
    if (!canMaintain()) return '当前角色没有版本维护权限。';
    if (state?.active.isPaused) return '客户订单已暂停。';
    if (state?.active.versionSourceType !== '手动创建') return '仅手动创建的客户订单支持版本维护。';
    if (!permitted(state.active.status)) return '客户订单状态不允许版本维护。';
    if (state.pending) return '客户订单存在进行中的修改单，不允许版本维护。';
    return '';
  }

  function start(no, currentRecord, fields) {
    const state = read(no);
    const error = maintainError(state);
    if (error) return { error };
    state.active.formFields = { ...state.active.formFields, ...fields };
    state.active.routeState = currentRecord.routeState ?? state.active.routeState;
    const record = {
      ...state.active, ...currentRecord, orderVersion: (++state.lastNumber).toFixed(1),
      versionSourceType: '手动创建', versionSourceNo: '', status: '创建',
      creator: actor(), modifier: actor(), createdAt: time(), modifiedAt: time(), effectiveAt: '', formFields: fields
    };
    delete record.contract;
    state.pending = { record, inheritContract: true };
    return write(state) ? { record } : { error: '版本维护单暂存失败，请重试。' };
  }

  function edit(no, version, update, fields, submit = false) {
    const state = read(no);
    if (state?.active.isPaused) return '客户订单已暂停。';
    const pending = state?.pending;
    if (!pending || pending.record.orderVersion !== version || !['创建', '驳回'].includes(pending.record.status)) {
      return '修改单状态已变化，请刷新页面。';
    }
    if (!submit && window.PrototypeAccess && !window.PrototypeAccess.can('customerOrders.edit')) return '当前角色没有保存权限。';
    if (submit && !canSubmit()) return '当前角色没有提交权限。';
    if (submit && window.PrototypeRuntime?.consumeFailure('orderSubmit') === 'timeout') {
      return '请求超时，修改单已保留，请稍后重试。';
    }
    if (!navigator.onLine) return '网络连接已断开，请恢复网络后重试。';
    const record = { ...pending.record, ...update, formFields: fields || pending.record.formFields, modifier: actor(), modifiedAt: time() };
    if (pending.inheritContract) delete record.contract;
    if (submit) {
      const error = validateSubmission(state.active, record);
      if (error) return error;
      record.status = '待审核';
      delete record.reviewError;
    }
    state.pending = { ...pending, record };
    return write(state) ? '' : '保存版本失败，请重试。';
  }

  function approve(no, version) {
    if (!canApprove()) return '当前角色没有审批权限。';
    if (!navigator.onLine) return '网络连接已断开，请恢复网络后重试。';
    const state = read(no);
    if (state?.active.isPaused) return '客户订单已暂停。';
    const pending = state?.pending?.record;
    const record = pending?.orderVersion === version ? pending : state?.active;
    if (record?.status !== '待审核' || record.orderVersion !== version) return '客户订单已不处于待审核状态，请刷新页面。';
    if (record === state.active) {
      record.status = '待履约';
      record.effectiveAt = time();
      return write(state) ? '' : '审批结果保存失败，请重试。';
    }
    const error = validate(state.active, record);
    if (error) {
      record.status = '驳回';
      record.reviewError = error;
      return write(state) ? error : '审批结果保存失败，请重试。';
    }
    const nextStatus = fulfillmentStatus(state.active);
    const rows = itemRows(record);
    if (rows.length) {
      record.orderGoodsQuantity = rows.reduce((sum, { item }) => sum + Number(item.standardQty ?? item.count ?? 0), 0);
      record.total = record.orderGoodsQuantity + ' ' + (rows[0].item.standardUnit || '');
      record.goods = [...new Set(rows.map(({ item }) => item.name).filter(Boolean))].join('、');
    }
    record.status = nextStatus;
    record.effectiveAt = time();
    if (state.pending.inheritContract) record.contract = state.active.contract;
    delete record.reviewError;
    state.history.unshift({ ...state.active, status: '历史版本' });
    state.active = record;
    state.pending = null;
    return write(state) ? '' : '审批结果保存失败，请重试。';
  }

  function changeReview(no, version, withdraw) {
    const state = read(no);
    if (state?.active.isPaused) return '客户订单已暂停。';
    const pending = state?.pending?.record;
    const record = pending?.orderVersion === version ? pending : state?.active;
    if (withdraw ? !canSubmit() : !canApprove()) return '当前角色没有执行此操作的权限。';
    if (!navigator.onLine) return '网络连接已断开，请恢复网络后重试。';
    if (record?.status !== '待审核' || record.orderVersion !== version) return '客户订单已不处于待审核状态，请刷新页面。';
    record.status = withdraw ? '创建' : '驳回';
    return write(state) ? '' : '保存审核结果失败，请重试。';
  }

  function manualOrderNos() {
    try { return JSON.parse(localStorage.getItem(manualOrdersKey) || '[]'); }
    catch (_error) { return []; }
  }

  function saveInitial(record, submit) {
    const state = read(record.no);
    if (submit && record.creationType === '客户需求方案' && !record.ourCompany?.trim()) return false;
    if (state && (state.active.isPaused || state.pending || state.active.effectiveAt || !['创建', '驳回'].includes(state.active.status))) return false;
    const active = {
      ...state?.active, ...record, orderVersion: record.orderVersion || '1.0', status: submit ? '待审核' : '创建',
      effectiveAt: '', orderConfirmationStatus: state?.active.versionSourceType === 'SSP'
        ? state.active.orderConfirmationStatus : '未确认', modifiedAt: time()
    };
    if (!state && active.creationType === '手动创建') {
      try { localStorage.setItem(manualOrdersKey, JSON.stringify([...new Set([active.no, ...manualOrderNos()])])); }
      catch (_error) { return false; }
    }
    return write({ history: [], pending: null, lastNumber: 1, ...state, active });
  }

  function updateContract(no, version, contract, orderStatus) {
    const state = read(no);
    if (state?.active.orderVersion !== version || (orderStatus && state.pending)) return false;
    state.active.contract = contract;
    if (orderStatus) state.active.status = orderStatus;
    return write(state);
  }

  function revoke(no, version) {
    const state = read(no);
    const record = state?.pending?.record;
    if (!canMaintain()) return '当前角色没有撤销版本维护权限。';
    if (!actionAllowed(record, 'revoke') || record.orderVersion !== version) {
      return '当前客户订单状态不支持撤销版本维护，请刷新页面。';
    }
    const error = validate({ ...record, routeState: record.routeState }, state.active);
    if (error) return error;
    state.pending = null;
    return write(state) ? '' : '撤销失败，请重试。';
  }

  function fulfillmentStatus(record) {
    return (record.hasEffectiveDelegation ?? (Number(record.fulfilledQuantity || 0) > 0 ||
      ['履约中', '已完结'].includes(record.status))) ? '履约中' : '待履约';
  }

  function setStatus(no, status) {
    const state = read(no);
    if (!state || state.pending || state.active.isPaused) return false;
    state.active.hasEffectiveDelegation ??= fulfillmentStatus(state.active) === '履约中';
    state.active.status = status;
    return write(state);
  }

  function remove(no) {
    const state = read(no);
    if (!actionAllowed(state?.active, 'remove') || state.pending) return false;
    return write({ ...state, deleted: true });
  }

  function confirm(order, contract) {
    const state = read(order.no);
    const active = state?.active;
    if (!active || active.isPaused || active.orderVersion !== order.orderVersion || !permitted(order.status)) return false;
    if (!permitted(active.status)) {
      if (!pendingStatuses.includes(active.status) || active.effectiveAt) return false;
      active.status = order.status;
      active.effectiveAt = time();
    }
    const previousContract = active.contract || {};
    active.orderConfirmationStatus = '已确认';
    active.contract = contract;
    const pending = state.pending?.record;
    if (pending) {
      pending.orderConfirmationStatus = '已确认';
      if (!state.pending.inheritContract) {
        const draftContract = pending.contract || {};
        const inheritedUpdates = Object.entries(contract).filter(([key]) => draftContract[key] === previousContract[key]);
        pending.contract = { ...draftContract, ...Object.fromEntries(inheritedUpdates) };
      }
    }
    return write(state);
  }

  function externalOrderNos() {
    return Object.keys(localStorage).filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length)).filter((no) => read(no)?.active.creationType === 'SSP');
  }

  function taskStates() {
    const numbers = new Set([
      ...Object.keys(data.customerOrders), ...window.DemandData.listGeneratedOrderNos(), ...manualOrderNos(), ...externalOrderNos()
    ]);
    return Array.from(numbers, read).filter(Boolean);
  }

  function activateTaskContract(record, template = {}, { newVersion = false } = {}) {
    const { no, version, attachments, approvals, ...settings } = template || {};
    const linked = no && !['—', '--'].includes(no);
    const contractNo = linked ? no : 'CRM-' + record.no.replace(/^FCO-?/, '');
    const contractVersion = linked && version && !['—', '--'].includes(version) ? version : 'V1.0';
    const versionNumber = Number.parseInt(String(contractVersion).replace(/^V/i, ''), 10) || 1;
    const stamp = time();
    const offline = !['E建签签约', 'elb'].includes(settings.signMethod);
    const signMethod = offline ? '线下签约' : 'E建签签约';
    const issue = linked && !newVersion ? approvals?.issue : undefined;
    record.contract = {
      ...settings, no: contractNo, version: linked && newVersion ? 'V' + (versionNumber + 1) + '.0' : contractVersion,
      createContract: 'y', bodyType: settings.bodyType || 'manual_upload', signMethod,
      status: '已生效', signingStatus: '已签署', customerSigning: '已签署',
      originalAttached: offline, reclaim: offline ? 'y' : 'n', reclaimStatus: offline ? '已回收' : '无需回收',
      signDateTop: offline ? stamp.slice(0, 10) : settings.signDateTop,
      attachments: linked && !newVersion ? attachments || [] : [],
      approvals: {
        ...(linked && !newVersion ? approvals : {}),
        issue: {
          ...issue, no: issue?.no || 'CRM-A-' + record.no + '-' + record.orderVersion,
          status: '已通过', content: offline ? 'SSP 下发任务，自动发起 CRM 合同并完成正本回收' : 'SSP 下发任务，自动发起 CRM 合同并完成签署',
          history: [{ time: stamp, status: '已通过', actor: '系统' }, ...(issue?.history || [])]
        }
      },
      sync: { result: '成功', time: stamp }
    };
  }

  function receiveTask({ externalSystemKey, externalOrderNo, planNo, taskOrder }) {
    if (!externalSystemKey || !externalOrderNo) return { error: '请填写外部系统主键和外部系统单号。' };
    const states = taskStates();
    const linked = states.find(({ active }) => active.externalSystemKey === externalSystemKey);
    const fields = {
      externalSystemKey, versionSourceType: 'SSP', versionSourceNo: externalOrderNo, orderConfirmationStatus: '已确认'
    };
    const persist = (state) => write(state) ? { no: state.active.no } : { error: 'SSP 任务保存失败。' };
    if (!planNo) {
      if (linked) {
        if (linked.active.sourcePlanNo) return { error: '该外部系统主键已关联客户需求方案。' };
        if (linked.active.contract?.status === '已生效') return { no: linked.active.no };
        activateTaskContract(linked.active, linked.active.contract);
        return persist(linked);
      }
      const task = taskOrder || data.resolveCustomerOrder('CO-20260904-BREAKBULK');
      const record = {
        ...copy(task), ...fields,
        no: 'FCO-SSP-' + Date.now().toString(36).toUpperCase(),
        creationType: 'SSP', sourceType: 'SSP', creationSourceNo: externalOrderNo, sourceNo: externalOrderNo,
        status: '创建', orderVersion: '1.0', isPaused: false, effectiveAt: '',
        createdAt: time(), modifiedAt: time(), creator: 'SSP',
        generatedLogisticsDemandQuantity: 0, fulfilledQuantity: 0, hasEffectiveDelegation: false
      };
      delete record.sourcePlanNo;
      delete record.sourcePlanVersion;
      delete record.demandNo;
      delete record.demandVersion;
      delete record.bookingSourceNo;
      delete record.hasNewVersion;
      delete record.activeVersion;
      delete record.newVersion;
      activateTaskContract(record, { ourCompany: record.ourCompany });
      return persist({ active: record, pending: null, history: [], lastNumber: 1 });
    }
    const plan = states.find(({ active }) => active.sourcePlanNo === planNo);
    if (!plan || (linked && linked !== plan) || (plan.active.externalSystemKey && plan.active.externalSystemKey !== externalSystemKey)) {
      return { error: '外部系统主键和方案 ID 无法匹配到同一笔客户订单。' };
    }
    if (linked) {
      if (plan.pending) return { error: '该订单已有进行中的修改单。' };
      const record = {
        ...copy(plan.active), ...fields, orderVersion: (++plan.lastNumber).toFixed(1),
        status: '创建', effectiveAt: '', createdAt: time(), modifiedAt: time(), creator: 'SSP', submittedAt: time()
      };
      activateTaskContract(record, plan.active.contract, { newVersion: true });
      plan.pending = { record };
    } else {
      Object.assign(plan.active, fields, { modifiedAt: time() });
      if (plan.active.contract?.status !== '已生效') activateTaskContract(plan.active, plan.active.contract);
    }
    return persist(plan);
  }

  function changeTask(externalSystemKey, action) {
    const state = taskStates().find(({ active }) => active.externalSystemKey === externalSystemKey);
    if (!state) return { error: '外部系统主键未匹配到客户订单。' };
    const { active, pending } = state;
    if (action === 'cancel') {
      if (!permitted(active.status) || pending) return { error: '订单状态不允许取消下发。' };
      if (active.contract?.no) {
        active.contract.approvals = { ...active.contract.approvals, void: {
          no: 'CRM-V-' + active.no, status: '审批中', content: 'SSP 取消下发任务，发起合同作废审批',
          history: [{ time: time(), status: '审批中', actor: 'SSP' }]
        } };
      }
      Object.assign(active, { status: '已作废', isPaused: false });
    } else {
      const isPaused = action === 'pause';
      active.isPaused = isPaused;
      if (pending) pending.record.isPaused = isPaused;
    }
    active.modifiedAt = time();
    return write(state) ? { no: active.no } : { error: 'SSP 任务状态保存失败。' };
  }

  window.CustomerOrderVersions = {
    prefix, info, comparison, maintainError: (no) => maintainError(read(no)), canMaintain, canSubmit, canApprove, permitted,
    locked: (no) => Boolean(read(no)?.pending), breakbulkIssue, actionAllowed, normalizeSource,
    receiveTask, changeTask, externalOrderNos,
    start, edit, approve, changeReview, revoke, setStatus, remove, confirm, saveInitial, manualOrderNos, updateContract, fulfillmentStatus, itemRows, fieldsToKeep
  };
})();
