(function () {
  'use strict';

  const data = window.DemandData;
  const ui = window.DemandUI;
  const esc = ui.escapeHtml;
  const $ = (id) => document.getElementById(id);
  const empty = '—';
  const tones = { 已提交: 'done', 已作废: 'closed', 草稿: 'closed', 待同步: 'pending', 待应用: 'pending', 已应用: 'done', 驳回: 'exception' };
  const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 6 });
  const qty = (value, unit) => format.format(value) + ' ' + unit;
  const status = (value) => ui.statusTag(value || empty, tones[value] || 'closed');
  const link = (label, action, tone = '') => `<button class="btn ${tone}" type="button" data-plan-action="${action}">${label}</button>`;
  const section = (title, body) => `<section class="booking-plan-section"><h3>${title}</h3>${body}</section>`;
  function productSummary(products) {
    return products.map((item) => item.name + ' ' + qty(item.qty, item.unit)).join('、');
  }

  function quantitySummary(items, valueOf) {
    const totals = new Map();
    items.forEach((item) => {
      const value = Number(valueOf(item) || 0);
      const unit = item.unit || item.standardUnit || '';
      if (!unit && !value) return;
      totals.set(unit, (totals.get(unit) || 0) + value);
    });
    return totals.size ? Array.from(totals, ([unit, value]) => qty(value, unit)).join('、') : qty(0, '');
  }

  function progressSummary(lines) {
    const total = quantitySummary(lines, (line) => line.qty);
    const generated = quantitySummary(lines, (line) => line.covered);
    const remaining = quantitySummary(lines, (line) => line.remaining);
    return ['需求总数量 ' + total, '已生成方案 ' + generated, '未生成方案 ' + remaining].join(' · ');
  }

  function planServiceItems(plan) {
    const record = plan.order?.record || plan.orderFields || {};
    const routeState = record.routeState || {};
    const scope = routeState.serviceScope || record.serviceScope || [];
    return Array.from(new Set(scope.filter(Boolean))).join('、') || '运输';
  }

  function planProductTotal(plan) {
    return quantitySummary(plan.products || [], (product) => product.qty ?? product.standardQty);
  }

  function mount(demand, refreshDetails, historicalVersion) {
    const params = new URLSearchParams(location.search);
    const drawer = $('bookingPlanDrawer');
    const directory = $('bookingPlanDirectory');
    const preview = $('bookingPlanPreview');
    const detailTab = $('bookingDetailTab');
    const plansTab = $('bookingPlansTab');
    let selected = params.get('plan');
    let view = ['plans', 'create-plan', 'create-order'].includes(params.get('action')) ? 'plans' : 'detail';
    let editingPlan;

    const current = () => data.makeRows().find((row) => row.demandNo === demand.no);
    const planFor = () => current()?.plans.find((plan) => plan.no === selected);
    const versionPending = () => demand.versions.find((version) => version.status === 'pending');
    const activeVersion = () => demand.versions.find((version) => version.version === demand.currentVersion && version.status === 'received');
    const canManage = (row) => demand.status === 'received' && data.canEditBookingPlans(row);
    const canCreate = (row) => canManage(row) && data.canStartBookingPlan(row) && Boolean(activeVersion());
    const canEdit = (plan, row) => canManage(row) && plan.status === '草稿' && plan.demandVersion === row.version;

    function switchView(nextView) {
      view = nextView;
      const url = new URL(location.href);
      if (view === 'plans') url.searchParams.set('action', 'plans');
      else url.searchParams.delete('action');
      if (view === 'plans' && selected) url.searchParams.set('plan', selected);
      else url.searchParams.delete('plan');
      history.replaceState(history.state, '', url);
      render();
    }

    function orderUrl(plan, embedded = ui.embedded) {
      const query = new URLSearchParams({
        no: plan.order.id, from: 'customer-demand-detail-v3-prototype.html', demandNo: demand.no, plan: plan.no
      });
      if (embedded) query.set('embed', '1');
      return 'customer-order-detail-prototype.html?' + query;
    }

    function orderLink(plan) {
      return plan.order ? `<a class="cell-link" href="${esc(orderUrl(plan))}">${esc(plan.order.id)}</a>` : empty;
    }

    function linkedDetails(plan) {
      const order = plan.order && (window.CustomerOrderVersions.info(plan.order.id).active || plan.order.record);
      const orders = window.PrototypeData;
      const displayStatus = orders.customerOrderDisplayStatus(order);
      const orderStatus = { 待审核: '创建', 驳回: '创建', 已完结: '已完成' }[displayStatus] || displayStatus;
      const confirmationStatus = order && (orders.customerOrderConfirmationStatus(order) === '已确认' ? '已确认' : '待确认');
      return `<dl class="booking-plan-fields booking-plan-links">
        <div class="booking-plan-field"><dt>方案编号</dt><dd>${esc(plan.no)}</dd></div>
        <div class="booking-plan-field"><dt>方案状态</dt><dd>${status(plan.status)}</dd></div>
        <div class="booking-plan-field"><dt>关联客户订单</dt><dd>${orderLink(plan)}</dd></div>
        <div class="booking-plan-field"><dt>方案协同状态</dt><dd>${status(plan.syncState)}</dd></div>
        <div class="booking-plan-field"><dt>客户订单状态</dt><dd>${esc(orderStatus || empty)}</dd></div>
        <div class="booking-plan-field"><dt>客户订单协同状态</dt><dd>${esc(confirmationStatus || empty)}</dd></div>
        <div class="booking-plan-field"><dt>股份物流方案</dt><dd>${plan.sharesNo ?
          `<a class="cell-link" href="service-requirement-plan-prototype.html?plan=${encodeURIComponent(plan.no)}" target="_blank" rel="noopener">${esc(plan.sharesNo)}</a>` : empty}</dd></div>
        </dl>`;
    }

    function planTabActions(plan) {
      const order = plan.order
        ? `<a class="btn" href="${esc(orderUrl(plan))}">查看客户订单</a>`
        : '<button class="btn" type="button" disabled>查看客户订单</button>';
      return `<div class="booking-plan-tab-actions">${order}</div>`;
    }

    function handlePlanAction(action, plan) {
      if (action === 'edit' && plan.status === '草稿' && plan.demandVersion === demand.currentVersion) open(plan);
      if (action === 'void' && plan.status === '已提交') openVoid(plan);
      if (action === 'retry') {
        const result = data.syncDemandServicePlans(demand.no, plan.no);
        if (result.error) return ui.showToast(result.error, 'error');
        render();
        ui.showToast('方案已回传股份', 'success');
      }
    }

    function renderPreview(plan, row) {
      if (!plan) {
        const hint = versionPending() ? '接收当前版本后可发起客户需求方案。' : canCreate(row) ? '发起方案后，可按批次分别安排物流和签约。' : '';
        preview.innerHTML = `<div class="booking-plan-empty"><strong>暂无客户需求方案</strong>${hint ? `<p>${hint}</p>` : ''}</div>`;
        return;
      }
      const canVoid = canManage(row) && plan.status === '已提交';
      const canRetry = canManage(row) && data.canSendBookingPlan(row) && !versionPending() && plan.status === '已提交'
        && plan.syncState === '待同步';
      const actions = (canEdit(plan, row) ? link('继续编辑', 'edit') : '')
        + (canRetry ? link('重试回传', 'retry', 'primary') : '') + (canVoid ? link('作废方案', 'void', 'danger') : '');
      preview.innerHTML = `<header class="booking-preview-head"><div class="booking-preview-actions">${actions}</div></header>
        <div class="booking-preview-body">${plan.reason ? `<p class="booking-plan-alert">${esc(plan.reason)}</p>` : ''}
        ${plan.status === '已作废' ? `<p class="booking-version-notice">已释放该方案占用的商品数量。作废原因 ${esc(plan.voidReason || empty)}</p>` : ''}
        ${section('关联单据', linkedDetails(plan))}
        ${section('方案详情', '<div data-plan-preview-form></div>')}
        </div>`;
      preview.querySelector('[data-plan-preview-form]').append(orderForm(plan, true, row));
    }

    function renderPlanTabs(plans, row) {
      directory.hidden = plans.length === 0;
      directory.innerHTML = plans.map((plan, index) => {
        const isSelected = plan.no === selected;
        return `<div class="booking-plan-tab-entry" role="presentation" data-plan-no="${esc(plan.no)}"><button type="button" id="bookingPlanTab-${index}" role="tab" aria-controls="bookingPlanPreview"
          aria-selected="${isSelected}" tabindex="${isSelected ? 0 : -1}" data-plan-no="${esc(plan.no)}">
          <strong class="booking-plan-tab-title">${esc(plan.no)}</strong>
          <span>${esc(planServiceItems(plan))}</span>
          <span>${esc(planProductTotal(plan))}</span>
          ${status(plan.status)}</button>${planTabActions(plan)}</div>`;
      }).join('');

      const activeTab = directory.querySelector('[aria-selected="true"]');
      if (!activeTab) {
        preview.removeAttribute('role');
        preview.removeAttribute('aria-labelledby');
        preview.removeAttribute('tabindex');
        return;
      }
      preview.setAttribute('role', 'tabpanel');
      preview.setAttribute('aria-labelledby', activeTab.id);
      preview.tabIndex = 0;
      if (view === 'plans') {
        const left = activeTab.offsetLeft;
        const right = left + activeTab.offsetWidth;
        if (left < directory.scrollLeft) directory.scrollLeft = left;
        else if (right > directory.scrollLeft + directory.clientWidth) directory.scrollLeft = right - directory.clientWidth;
      }
    }

    function render() {
      const row = current();
      const plans = row?.plans || [];
      if (!plans.some((plan) => plan.no === selected)) selected = plans[0]?.no;
      const latestVersion = demand.versions.at(-1)?.version || demand.currentVersion;
      const canSwitch = demand.status !== 'created' || Number(latestVersion?.replace(/^V/i, '')) > 1;
      const history = Boolean(historicalVersion());
      if (!canSwitch) view = 'detail';
      const showingPlans = !history && view === 'plans';
      $('bookingViewSwitch').hidden = history || !canSwitch;
      $('bookingPlanCount').textContent = plans.length;
      const lines = row?.lineItems || [];
      $('bookingPlanProgress').textContent = lines.length ? progressSummary(lines) : '需求总数量 0 · 已生成方案 0 · 未生成方案 0';
      $('overviewPanel').hidden = showingPlans;
      $('bookingPlansPanel').hidden = !showingPlans;
      detailTab.setAttribute('aria-selected', String(!showingPlans));
      plansTab.setAttribute('aria-selected', String(showingPlans));
      detailTab.tabIndex = showingPlans ? -1 : 0;
      plansTab.tabIndex = showingPlans ? 0 : -1;
      $('bookingPlanCreate').hidden = history || !canCreate(row);
      const activePlan = plans.find((plan) => plan.no === selected);
      renderPlanTabs(plans, row);
      if (showingPlans) renderPreview(activePlan, row);
    }

    function sourceSnapshot() {
      const transport = demand.transportRequirement;
      return {
        no: demand.source.no, customer: demand.customer, company: demand.ourCompany, supplier: demand.source.supplier,
        merchant: demand.source.merchant, origin: transport.originPort, destination: transport.destinationPort,
        originTerminal: transport.originTerminal, destinationTerminal: transport.destinationTerminal, transport,
        latestShipmentDate: transport.latestShipmentDate, direct: transport.directSailing, commission: transport.commissionRate,
        dischargeTerms: transport.dischargeTerms, vesselCertificate: transport.vesselCertificateRequirement,
        vesselAge: transport.vesselAgeRequirement, contract: demand.contractAgreement, org: demand.receiveOrg,
        customerBusinessUnit: demand.customerBusinessUnit, businessDate: demand.businessDate, tradeTerms: demand.tradeTerms,
        phone: demand.contactPhone, email: demand.contactEmail
      };
    }

    function newPlan() {
      const source = sourceSnapshot();
      const no = 'XQFA' + new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date()).replaceAll('-', '')
        + '-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
      return { no, version: 'V1', demandVersion: demand.currentVersion, status: '草稿', source, products: [], fields: data.planDefaults(source) };
    }

    function orderForm(plan, readonly, row) {
      const remaining = new Map(row.lineItems.map((line) => [line.id, line.remaining]));
      const previous = new Map(plan.products.map((product) => [product.lineId, product]));
      const products = !readonly && !plan.orderFields ? demand.lines.flatMap((line) => {
        const quantity = remaining.get(line.id);
        if (!quantity) return [];
        const product = previous.get(line.id);
        return [{ ...line, ...product, lineId: line.id, qty: product?.qty ?? quantity, required: line.required,
          packageQuantity: product?.packageQuantity ?? (line.required ? Math.round((line.packageQuantity || 0) * quantity / line.required) : 0) }];
      }) : plan.products;
      const template = { ...plan, products };
      const record = structuredClone(plan.orderFields || plan.order?.record || data.createPlanOrder(row, template).record);
      record.no = plan.no;
      record.contract = { ...record.contract };
      if (record.contract.createContract === '是') record.contract.createContract = 'y';
      if (record.contract.createContract === '否') record.contract.createContract = 'n';
      const stage = document.createElement('iframe');
      stage.className = 'booking-plan-order-frame';
      stage.title = readonly ? '客户需求方案详情' : '客户需求方案表单';
      stage.name = JSON.stringify(record);
      stage.src = 'customer-order-detail-prototype.html?' + new URLSearchParams({
        planForm: readonly ? 'view' : 'edit', plan: plan.no, demandNo: demand.no, demandVersion: plan.demandVersion, embed: '1', v: '20261215c'
      });
      return stage;
    }

    function persistForm(plan, record, submit) {
      if (submit && !record.ourCompany?.trim()) return '请选择我方公司。';
      const row = current();
      if (!canEdit(plan, row)) return '需求状态或生效版本已变化，请返回后重试。';
      const existingDraft = row.plans.some((item) => item.no === plan.no && item.status === '草稿');
      if (row.stopsReceivingPlans && (submit || !existingDraft)) return '订舱单已停止接收方案。';
      const lines = new Map(row.lineItems.map((item) => [item.id, item]));
      const products = record.routeState.orderProducts.filter((item) => Number(item.standardQty) !== 0).map((item) => {
        const lineId = item.sourceProductId || item.id;
        return { ...item, lineId, required: lines.get(lineId)?.qty, qty: Number(item.standardQty), unit: item.standardUnit };
      });
      if (submit && !products.length) return '请至少填写一项大于零的商品标准数量。';
      const excessive = products.find((product) => !(product.qty > 0) || product.qty > (lines.get(product.lineId)?.remaining ?? 0));
      if (excessive) {
        const remaining = lines.get(excessive.lineId)?.remaining ?? 0;
        return excessive.name + '的标准数量应在 0 到 ' + qty(remaining, excessive.unit) + ' 之间。';
      }
      const firstRoute = record.routeState.routes[0] || {};
      const firstFee = record.routeState.estimatedReceivables[0] || {};
      const fields = { ...plan.fields, origin: record.origin, destination: record.destination,
        price: firstFee.unitPrice ?? '', currency: firstFee.currency ?? '', freightTerm: firstRoute.freightTerms || '' };
      const next = { ...plan, products, fields, orderFields: record };
      if (submit) {
        const included = new Set(products.map((item) => item.lineId));
        record.routeState.orderProducts = record.routeState.orderProducts.filter((item) => included.has(item.sourceProductId || item.id));
        for (const route of record.routeState.routes) {
          route.items = route.items.filter((item) => included.has(item.sourceProductId || item.id));
        }
        next.status = '已提交';
        next.submittedAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium' }).format(new Date());
        const no = 'FCO' + plan.no.slice(4);
        next.order = { id: no, status: '已提交', products, record: { ...record, no, status: '待审核' } };
        next.syncState = '待同步';
        if (!navigator.onLine) next.reason = '网络未连接，恢复后可重试回传。';
      }
      if (!data.savePlan(demand.no, next)) return '方案保存失败，请核对状态和可安排余量后重试。';
      const sync = submit ? data.syncDemandServicePlans(demand.no, next.no) : null;
      selected = next.no;
      refreshDetails();
      switchView('plans');
      const feedback = sync?.error ? '方案及客户订单已提交，方案待同步。' + sync.error
        : '方案及客户订单已提交，已回传股份';
      ui.showToast(submit ? feedback : '方案草稿已保存', sync?.error ? 'error' : 'success');
      return '';
    }

    function open(plan, isNew = false) {
      const row = current();
      if (isNew ? !canCreate(row) : !canEdit(plan, row)) return;
      editingPlan = plan;
      drawer.classList.add('booking-plan-form-drawer');
      drawer.innerHTML = `<div class="demand-logistics-drawer-shell">
        <header class="demand-dialog-head"><div><h2 id="bookingPlanDrawerTitle">${row.plans.some((item) => item.no === plan.no) ? '编辑客户需求方案' : '发起需求方案'}</h2>
          <span class="booking-muted">${esc(demand.no)} · ${esc(data.bookingVersionLabel(plan.demandVersion))} · ${esc(plan.no)}</span></div>
          <button class="demand-dialog-close" type="button" aria-label="关闭" data-close><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
        <p class="booking-plan-availability">可安排余量 ${esc(row.lineItems.map((item) => item.name + ' ' + qty(item.remaining, item.unit)).join('、'))}</p></div>`;
      drawer.firstElementChild.append(orderForm(plan, false, row));
      ui.openDialog(drawer);
    }

    window.addEventListener('message', (event) => {
      if (!editingPlan || !drawer.open || event.data?.type !== 'ct-save-booking-plan' ||
          event.source !== drawer.querySelector('iframe')?.contentWindow || !event.ports[0] ||
          (location.protocol !== 'file:' && event.origin !== location.origin)) return;
      const error = persistForm(editingPlan, event.data.record, event.data.submit);
      event.ports[0].postMessage({ error });
      if (!error) ui.closeDialog(drawer);
    });
    drawer.addEventListener('close', () => { editingPlan = undefined; });

    function openVoid(plan) {
      drawer.classList.remove('booking-plan-form-drawer');
      drawer.innerHTML = `<form class="demand-logistics-drawer-shell">
        <header class="demand-dialog-head"><h2 id="bookingPlanDrawerTitle">作废客户需求方案</h2></header>
        <div class="demand-dialog-body booking-drawer-body">
          <p>作废 ${esc(plan.no)} 后，将释放 ${esc(productSummary(plan.products))}。已生成的客户订单仍可查询。</p>
          <label class="booking-plan-form-field"><span>作废原因</span><input class="control" name="reason" required maxlength="200"></label></div>
        <footer class="demand-dialog-footer booking-drawer-footer"><button type="button" class="btn" data-close>取消</button>
          <button type="submit" class="btn danger">确认作废</button></footer></form>`;
      const form = drawer.querySelector('form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const reason = form.elements.reason;
        if (!reason.value.trim()) {
          reason.value = '';
          reason.reportValidity();
          return;
        }
        const row = current();
        if (!data.canEditBookingPlans(row) ||
            !data.savePlan(demand.no, { ...plan, status: '已作废', voidReason: reason.value.trim(), voidedAt: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) })) {
          ui.showToast('需求或方案状态已变化，请关闭后重试', 'error');
          return;
        }
        ui.closeDialog(drawer);
        refreshDetails();
        render();
        ui.showToast('方案已作废，商品占用已释放', 'success');
      });
      ui.openDialog(drawer);
    }

    function openNew() {
      switchView('plans');
      if (canCreate(current())) open(newPlan(), true);
    }

    detailTab.addEventListener('click', () => switchView('detail'));
    plansTab.addEventListener('click', () => switchView('plans'));
    $('bookingViewSwitch').addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 'detail' : event.key === 'End' ? 'plans' : view === 'plans' ? 'detail' : 'plans';
      switchView(next);
      (next === 'plans' ? plansTab : detailTab).focus();
    });
    $('bookingPlanCreate').addEventListener('click', openNew);
    function selectPlanTab(tab) {
      if (tab.dataset.planNo !== selected) {
        selected = tab.dataset.planNo;
        switchView('plans');
      }
      directory.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    }

    directory.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) selectPlanTab(tab);
    });
    directory.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      const tabs = Array.from(directory.querySelectorAll('[role="tab"]'));
      const index = tabs.indexOf(event.target);
      if (index < 0) return;
      let nextIndex;
      switch (event.key) {
        case 'ArrowRight': nextIndex = (index + 1) % tabs.length; break;
        case 'ArrowLeft': nextIndex = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': nextIndex = 0; break;
        default: nextIndex = tabs.length - 1;
      }
      event.preventDefault();
      selectPlanTab(tabs[nextIndex]);
    });
    preview.addEventListener('click', (event) => {
      const plan = planFor();
      if (!plan) return;
      const action = event.target.closest('[data-plan-action]')?.dataset.planAction;
      if (action) handlePlanAction(action, plan);
    });
    drawer.addEventListener('click', (event) => {
      if (event.target === drawer || event.target.closest('[data-close]')) ui.closeDialog(drawer);
    });
    window.addEventListener('storage', (event) => {
      if (event.key?.startsWith(window.CustomerOrderVersions.prefix)) render();
    });
    window.addEventListener('pageshow', (event) => { if (event.persisted) render(); });
    return { render, openNew };
  }

  window.BookingPlans = { mount };
})();
