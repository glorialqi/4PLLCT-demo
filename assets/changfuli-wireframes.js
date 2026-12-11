(() => {
  'use strict';

  const content = document.querySelector('#content');
  const scenario = document.querySelector('#scenario');
  const drawer = document.querySelector('#drawer');
  const modal = document.querySelector('#modal');
  const toast = document.querySelector('#toast');
  const demandNo = 'XQ202610280031';
  const sourceNo = 'LSR202612010001';
  const customer = '昌富利（厦门）有限公司';
  const ownCompany = '厦门建发物流有限公司';
  const tradeNo = 'FGQXE230927QDC-AC-CFL';
  const route = '青岛港 → 胡志明港';
  const deadline = '2026-12-28';
  const submittedAt = '12-11 10:30';
  const reasons = {
    rejected: '股份退回：请补充商品防潮说明。',
    timeout: 'SSP 回执超时，可重试本次提交。',
    orderFail: '客户订单已生成，提交失败。',
    paused: '股份暂停接收新方案，待恢复后可重试。'
  };

  let state;
  let screen = 'list';
  let demandView = 'details';
  let sharesView = 'plans';
  let selectedPlanId = 1;
  let taskView = 'water';
  let orderId = 1;
  let sharesId = 1;
  let filters = { no:'', source:'', progress:'', status:'全部' };
  let toastTimer;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const badge = (label, tone = '') => `<span class="badge ${tone}">${esc(label)}</span>`;
  const action = (label, name, style = '', data = '', disabled = false) =>
    `<button class="${style === 'link' ? 'link' : `btn ${style}`}" type="button" data-action="${name}" ${data} ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
  const table = (head, rows, label, wide = false) =>
    `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(label)}"><table class="${wide ? 'table-wide' : ''}"><thead><tr>${head.map((col) => `<th scope="col">${esc(col)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join('')}</tr>`).join('') : `<tr><td class="empty" colspan="${head.length}">暂无${esc(label)}</td></tr>`}</tbody></table></div>`;
  const panel = (title, html, { controls = '', id = '', isTable = false } = {}) =>
    `<section class="panel"${id ? ` id="${id}"` : ''}><header class="panel-head"><h2>${esc(title)}</h2>${controls}</header>${isTable ? html : `<div class="panel-body">${html}</div>`}</section>`;
  const fold = (title, html, isTable = false) =>
    `<details class="panel" open><summary>${esc(title)}</summary>${isTable ? html : `<div class="panel-body">${html}</div>`}</details>`;
  const fields = (values) => `<dl class="grid kv">${values.map(([label, value, size = '']) =>
    `<div class="field ${size}"><dt>${esc(label)}</dt><dd>${esc(value ?? '—')}</dd></div>`).join('')}</dl>`;
  const input = (label, name, value = '', { type = 'text', disabled = false, size = '', required = false, min, step } = {}) =>
    `<label class="field ${size}"><span>${esc(label)}</span><input class="control" name="${name}" type="${type}" value="${esc(value)}"${disabled ? ' disabled' : ''}${required ? ' required' : ''}${min != null ? ` min="${min}"` : ''}${step != null ? ` step="${step}"` : ''}></label>`;
  const select = (label, name, options, value, disabled = false) =>
    `<label class="field"><span>${esc(label)}</span><select class="control" name="${name}"${disabled ? ' disabled' : ''}>${options.map((opt) => `<option${opt === value ? ' selected' : ''}>${esc(opt)}</option>`).join('')}</select></label>`;
  const note = (label, name, value, disabled) =>
    `<label class="field full"><span>${esc(label)}</span><textarea class="control" name="${name}"${disabled ? ' disabled' : ''}>${esc(value)}</textarea></label>`;
  const dataId = (id) => `data-id="${id}"`;
  const get = (id) => state.plans.find((plan) => plan.id === Number(id));
  const planNo = (id) => `XQFA20261211${String(id).padStart(4,'0')}`;
  const orderNo = (id) => `CO20261211${String(id).padStart(4,'0')}`;
  const sharesNo = (id, version) => `LSP20261211${String((version - 1) * 10 + id).padStart(4,'0')}`;
  const version = (n) => `V${n}`;

  function makePlan(id, qty, extras = {}) {
    return {
      id, qty, revision:1, fromVersion:state?.version ?? 1, status:'已提交',
      sync:'待股份确认', failure:'', order:'已提交', note:'装货前确认货物防潮措施。',
      origin:'青岛港', destination:'胡志明港', laycanStart:'2026-12-20', laycanEnd:'2026-12-23',
      price:35, currency:'USD', transport:'海船运输', shipping:'国际航运', originTerminal:'青岛港前湾码头',
      destinationTerminal:'', direct:'是', lashing:'是', cqd:'是', commission:'1.025625', bookingManager:'林敏',
      cargoDescription:'花纹卷板', packaging:'钢带捆扎', pieceWeight:10, tolerance:'10% / 10%', transportTerm:'港到港',
      invoicing:'一票制（9点）', freightTerm:'FIO', paymentDays:30, pricingMode:'固定报价', package:'是', applyTogether:'是',
      tax:'9', fx:'7.10', history:[], ...extras
    };
  }

  function seed(name, notify = false) {
    state = { name, version:name === 'new' ? 0 : 1, pending:name === 'new' ? 1 : name === 'pending' ? 2 : 0, paused:name === 'paused', plans:[], company:ownCompany };
    if (!['new','empty'].includes(name)) state.plans.push(makePlan(1,50));
    if (['complete','void'].includes(name)) state.plans.push(makePlan(2,30));
    const first = state.plans[0];
    if (name === 'draft') Object.assign(first,{status:'草稿',sync:'—',order:'—'});
    if (name === 'submitted') first.sync = '同步中';
    if (['rejected','timeout'].includes(name)) Object.assign(first,{sync:'同步失败', failure:reasons[name], failureType:name});
    if (name === 'paused') Object.assign(first,{sync:'同步失败',failure:reasons.paused,failureType:'paused'});
    if (name === 'orderFail') Object.assign(first,{order:'提交失败'});
    if (name === 'confirmed') first.sync = '已确认';
    if (name === 'void') first.status = '已作废';
    scenario.value = name;
    orderId = 1;
    sharesId = 1;
    selectedPlanId = 1;
    taskView = 'water';
    filters = { no:'', source:'', progress:'', status:'全部' };
    clearTimeout(toastTimer);
    toast.hidden = true;
    closeDialogs();
    render({top:true});
    if (notify) announce('已恢复当前演示场景。');
  }

  const demandQty = () => state.version === 2 ? 100 : 80;
  const occupied = () => state.plans.filter((item) => item.status === '已提交').reduce((sum,item) => sum + item.qty,0);
  const remaining = () => Math.max(0,demandQty() - occupied());
  const progress = () => occupied() === 0 ? '未生成' : remaining() === 0 ? '已全部生成' : '部分生成';
  const demandStatus = () => state.pending ? '待接收' : '执行中';
  const showOrder = (plan) => plan?.order && plan.order !== '—';
  const canCreate = () => !state.pending && state.version > 0;

  function announce(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; },4200);
  }

  function heading(title, subtitle, controls = '', status = '') {
    return `<header class="heading"><div><h1>${esc(title)} ${status}</h1><p class="muted">${esc(subtitle)}</p></div><div class="actions">${controls}</div></header>`;
  }

  function renderList() {
    const row = {
      no:demandNo, source:sourceNo, progress:progress(), status:demandStatus(), newest:version(state.pending || state.version),
      link:action(demandNo,'detail','link'), summary:`花纹卷板 ${demandQty()} 吨 <small>／ 已覆盖 ${occupied()} 吨</small>`
    };
    const matches = row.no.toLowerCase().includes(filters.no.toLowerCase()) && row.source.toLowerCase().includes(filters.source.toLowerCase())
      && (!filters.progress || filters.progress === row.progress) && (filters.status === '全部' || filters.status === row.status);
    const query = `<form id="query-form" class="query"><div class="grid">
      ${input('租船订舱单号','no',filters.no)}
      ${input('客户','customer',customer,{disabled:true})}
      ${input('来源系统','system','SSP',{disabled:true})}
      ${input('来源类型','type','服务要求',{disabled:true})}
      ${input('来源单号（LSR）','source',filters.source)}
      ${select('方案生成进度','progress',['全部','未生成','部分生成','已全部生成'],filters.progress || '全部')}
      </div><div class="actions query-actions">${action('重置','clear-query')}<button class="btn primary" type="submit">查询</button></div></form>`;
    const tabs = ['全部','创建','待接收','执行中','已拒绝','已完成'].map((label) =>
      `<button type="button" data-action="status-filter" data-status="${label}" aria-pressed="${filters.status === label}">${label} (${label === '全部' || label === row.status ? 1 : 0})</button>`).join('');
    const rows = matches ? [[
      `<div class="stack nowrap">${row.link}<small>最新 ${row.newest}</small></div>`, badge(row.status,state.pending ? 'warn' : 'blue'),
      badge(row.progress,row.progress === '已全部生成' ? 'good' : 'blue'), esc(customer),
      row.summary, route, deadline, `<div class="stack nowrap"><strong>${sourceNo}</strong><small>SSP · 服务要求</small></div>`,
      action(state.pending ? '查看待接收' : '查看方案', state.pending ? 'detail' : 'plans','link')
    ]] : [];
    return heading('租船订舱单列表','4PL 客户需求单') + panel('查询条件',query) +
      `<section class="panel"><div aria-label="需求状态" class="tabstrip">${tabs}</div>${table(
        ['租船订舱单号','需求状态','方案生成进度','客户','商品及数量','水运线路','最迟装运日期','来源订舱单号','操作'],
        rows,'租船订舱单',true)}<div class="table-foot"><small>共 ${rows.length} 条</small><small>第 1 页</small></div></section>`;
  }

  function bookingShell({ title, no, metadata, view, toggle, count, body, controls }) {
    const tab = (id, label) => `<button type="button" data-action="${toggle}" data-view="${id}" aria-pressed="${view === id}">${label}${id === 'plans' ? badge(count,'blue') : ''}</button>`;
    return `<article class="booking"><header class="booking-head"><div class="inline"><h1>${title}</h1><span class="booking-number">${no}</span>${metadata}</div>
      <div class="switcher" role="group" aria-label="订舱单视图">${tab('details','查看详情')}${tab('plans','查看方案')}</div></header>
      <div class="booking-body">${body}</div><footer class="booking-foot">${controls}</footer></article>`;
  }

  function planStatus(plan, shares) {
    if (shares) return plan.sync === '已确认' ? badge('已应用','good') : badge('待应用','blue');
    if (plan.status !== '已提交') return badge(plan.status);
    const tone = plan.sync === '同步失败' ? 'bad' : plan.sync === '已确认' ? 'good' : 'blue';
    return badge(plan.sync,tone);
  }

  function planActions(plan) {
    const id = dataId(plan.id);
    const controls = [action('查看详情','view-plan','',id)];
    if (plan.status === '草稿') controls.push(action('继续编辑','edit-plan','primary',id));
    if (plan.status === '已提交' && plan.failureType === 'rejected') controls.push(action('修改方案','edit-plan','primary',id));
    if (plan.status === '已提交' && plan.failureType === 'timeout') controls.push(action('重试回传','retry-sync','primary',id));
    if (plan.status === '已提交' && plan.order === '提交失败') controls.push(action('重试提交','retry-order','primary',id));
    return controls.join('');
  }

  function renderPlanWorkspace(plans, chosen, shares = false) {
    const label = shares ? '物流方案' : '客户需求方案列表';
    const directory = plans.map((plan) => {
      const selected = plan.id === chosen?.id;
      const no = shares ? sharesNo(plan.id,plan.revision) : planNo(plan.id);
      const link = action(no,shares ? 'select-shares-plan' : 'select-demand-plan','link',
        `${dataId(plan.id)} aria-pressed="${selected}"`);
      const order = !shares && showOrder(plan)
        ? `<p>${action(orderNo(plan.id),'order','link',dataId(plan.id))}<small> · ${esc(plan.order)}</small></p>`
        : '';
      return `<li class="index-item${selected ? ' selected' : ''}"><div class="inline">${planStatus(plan,shares)}</div>${link}
        <p>花纹卷板 <strong>${plan.qty} 吨</strong> <small>· ${version(plan.revision)}</small></p><p class="muted">${esc(plan.origin)} → ${esc(plan.destination)}</p>
        ${shares ? `<p class="muted">${planNo(plan.id)}</p>` : order}</li>`;
    }).join('');
    const summary = shares ? '' : `<div class="table-foot"><small>${plans.length} 份方案</small><strong>需求 ${demandQty()} 吨 · 已覆盖 ${occupied()} 吨 · 剩余 ${remaining()} 吨</strong></div>`;
    const reference = shares && chosen ? sharesNo(chosen.id,chosen.revision) : chosen ? planNo(chosen.id) : '';
    const preview = chosen ? renderSelectedPlan(chosen,reference,shares)
      : `<p class="empty">${shares ? '暂无已收到的物流方案' : '暂无客户需求方案'}</p>`;
    return `<section class="panel" id="plan-section"><header class="panel-head"><h2>${label}</h2>
      ${!shares && canCreate() ? action('发起客户需求方案','add-plan','primary') : ''}</header>
      <div class="panel-body"><div class="plan-layout"><aside class="plan-index" aria-label="${label}">
      <header><strong>方案目录</strong>${badge(plans.length)}</header><ol>${directory}</ol></aside>
      <div class="plan-view">${preview}</div></div></div>${summary}</section>`;
  }

  function renderSelectedPlan(plan, reference, shares) {
    const id = dataId(plan.id);
    const order = !shares && showOrder(plan)
      ? `<span>关联订单 ${action(orderNo(plan.id),'order','link',id)}　${badge(plan.order,plan.order === '提交失败' ? 'bad' : 'good')}</span>` : '';
    const heading = `<header class="plan-view-head"><div><div class="inline">${planStatus(plan,shares)}
      <h2>水运件杂方案</h2><small>${reference} · ${version(plan.revision)}</small></div>
      <div class="plan-meta"><small>${shares ? `4PL 来源方案 ${planNo(plan.id)} · ${version(plan.revision)}` : `${demandNo} · 来源需求 ${version(plan.fromVersion)}`}</small>
      <small>提交时间 ${plan.status === '草稿' ? '—' : submittedAt}</small><small>供应商商户 ${ownCompany}</small></div>
      ${order ? `<div class="plan-meta">${order}</div>` : ''}</div>
      <div class="actions">${shares ? '' : planActions(plan)}</div></header>`;
    const failure = plan.failure ? `<p class="alert bad" role="status">${esc(plan.failure)}</p>` : '';
    const commercial = fields([
      ['合同状态',plan.sync === '已确认' ? '已签约' : '待签约'],['合同约定','E建签 · 系统自动生成','wide'],
      ['股份委托',plan.sync === '已确认' ? 'LRY202612110001' : '—']
    ]);
    return heading + `<div class="plan-view-body">${failure}
      <section><h3 class="section-title">方案委托信息</h3>${fields([['委托备注',plan.note,'wide'],
        ['来源订舱单',sourceNo],['本次安排量',`${plan.qty} 吨`]])}</section>
      <section><h3 class="section-title">合同信息</h3>${commercial}</section>
      <section><h3 class="section-title">方案任务（1）</h3>${renderTask(plan)}</section></div>`;
  }

  function renderTask(plan) {
    const tabs = [
      ['water','水运任务信息'],['route','线路信息'],['requirements','任务要求'],
      ['fees','费用信息'],['vessel','船舶信息'],['files','附件信息']
    ];
    const sections = {
      water: () => fields([
        ['水运运输类型',plan.transport],['航运类型',plan.shipping],['LAYCAN 开始时间',plan.laycanStart],['LAYCAN 结束时间',plan.laycanEnd],
        ['是否 CQD',plan.cqd],['是否直航',plan.direct],['是否含绑',plan.lashing],['佣金比例（%）',plan.commission],
        ...(plan.cqd === '否' ? [['装率（吨/天）',plan.loadRate],['卸率（吨/天）',plan.unloadRate]] : []),
        ['订舱经理',plan.bookingManager],['附加条款',plan.note,'wide']
      ]),
      route: () => fields([
        ['起运港',plan.origin],['起运码头',plan.originTerminal || '—'],['目的港',plan.destination],['卸港码头',plan.destinationTerminal || '—'],
        ['提货商品',`花纹卷板 ${plan.qty} 吨`,'wide'],['目的点商品',`花纹卷板 ${plan.qty} 吨`,'wide']
      ]),
      requirements: () => fields([
        ['服务项','水运'],['装运类别','件杂货'],['运输条款',plan.transportTerm],['最迟装运日期',deadline],
        ['船龄要求','不超过 20 年'],['船证要求','—']
      ]),
      fees: () => fields([
        ['开票要求',plan.invoicing],['运费条款',plan.freightTerm],['运费账期',`${plan.paymentDays} 天`],['运费含税单价',`${plan.price} ${plan.currency}/吨`],
        ['合计',`${plan.price * plan.qty} ${plan.currency}`],['是否包干',plan.package],['方案须一并应用',plan.applyTogether]
      ]),
      vessel: () => fields([['船名 / MMSI',plan.vessel || '—','wide'],['IMO','—'],['船籍','—']]),
      files: () => fields([['方案附件','船东条款.pdf','wide'],['签约附件',plan.sync === '已确认' ? 'signed-contract.pdf' : '—','wide']])
    };
    const links = tabs.map(([key,label]) =>
      `<button type="button" data-action="task-view" data-view="${key}" aria-pressed="${taskView === key}">${label}</button>`).join('');
    return `<div class="task-sheet"><header class="task-head">${badge('任务 1','blue')}<strong>${esc(plan.origin)} → ${esc(plan.destination)}</strong>${badge('件杂货','blue')}</header>
      <div class="tabstrip" role="group" aria-label="水运任务信息分区">${links}</div>
      <div class="task-content">${sections[taskView]()}</div></div>`;
  }

  function bookingFields() {
    return fields([
      ['运输类型','水运'],['装运类别','件杂货'],['最迟装运日期',deadline],['卸货条款','—'],['是否直航','是'],['佣金比例（%）','1.025625'],
      ['起运港','青岛港'],['起运港国别/地区','中国 · 山东青岛'],['装港码头','青岛港前湾码头'],['起运港联系人','赵先生'],['联系方式','—'],
      ['船证要求','—'],['目的港','胡志明港'],['目的港国别/地区','越南 · 胡志明市'],['卸港码头','—'],['目的港联系人','—'],['联系方式','—'],['船龄要求','不超过 20 年'],
      ['服务内容','国际水运件杂运输，商品按批安排。','wide'],['订舱备注','临装前核实船证。','wide']
    ]);
  }

  function productTable(qty, label, withProgress = false) {
    const headers = ['商品中文名','标准数量','单件重量','规格尺寸','包装数量 / 单位','溢装 / 短装','货值合计 / 币种','贸易合同号'];
    const values = ['花纹卷板',`${qty} 吨`,'10 吨','按卷','8 卷','10% / 10%',`${(qty * 545).toLocaleString('zh-CN')}.00 CNY`,tradeNo];
    if (withProgress) {
      headers.splice(2,0,'已覆盖','剩余');
      values.splice(2,0,`${occupied()} 吨`,`${remaining()} 吨`);
    }
    return table(headers,[values],label,true);
  }

  function renderDetail() {
    const stateBadge = badge(demandStatus(),state.pending ? 'warn' : 'blue');
    const controls = [action('返回列表','list'),action('查看历史版本','history')];
    if (state.pending) controls.push(action('接收','receive','primary'));
    else if (canCreate() && demandView === 'details') controls.push(action('发起客户需求方案','add-plan','primary'));
    const versions = state.pending && state.version
      ? `<div class="alert" role="status"><strong>${version(state.pending)} 待接收</strong>　当前生效版本 ${version(state.version)}。下方展示生效版及既有方案。${action('查看版本差异','history','link')}</div>` : '';
    const details = fold('组织信息',fields([
      ['业务员',state.version ? '林敏' : '—'],['业务员部门',state.version ? '国际物流部' : '—'],['经营单位',state.version ? '国际物流事业部' : '—'],
      ['核算组',state.version ? '水运件杂组' : '—'],['业务员公司',state.version ? '厦门建发股份有限公司' : '—','wide']
    ])) + fold('基本信息',fields([
        ['客户',customer,'wide'],['我方公司',state.version ? state.company : '待接收时录入','wide'],['来源系统','SSP'],['来源类型','服务要求'],
        ['来源单号',sourceNo],['客户需求场景','昌富利租船订舱'],['服务范围','运输'],['方案生成进度',progress()],['业务日期','2026-12-11']
      ])) + fold('商品信息',productTable(demandQty(),'需求商品',true),true) +
      fold('水运件杂要求',bookingFields()) +
      fold('合同约定',fields([['签约方式','E建签'],['合同正文','系统自动生成'],['贸易条款','FOB']])) +
      fold('保险约定与来源附件',fields([['是否需投保','否'],['来源附件','装船要求.pdf','wide']])) +
      fold('版本记录',versionTable(),true);
    const body = demandView === 'plans' ? renderPlanWorkspace(state.plans,get(selectedPlanId) ?? state.plans[0]) : details;
    return bookingShell({
      title:'租船订舱单详情',no:demandNo,metadata:badge(version(state.pending || state.version)) + stateBadge +
        `<small>股份来源 <strong>${sourceNo}</strong></small>` +
        (state.version ? `<small>当前生效 ${version(state.version)}</small>` : ''),
      view:demandView,toggle:'demand-view',count:state.plans.length,body:versions + body,controls:controls.join('')
    });
  }

  function renderOrder() {
    const plan = get(orderId);
    const controls = [action('返回需求方案','plans')].join('');
    if (!showOrder(plan)) return heading('客户订单详情','从方案提交结果查看对应的客户订单。',controls) +
      panel('关联订单','<p class="empty">当前演示场景尚未生成客户订单。</p>');
    const versionAtOrder = plan.orderSourceVersion || 1;
    const status = plan.status === '已作废' ? '关联方案已作废' : plan.order;
    const statusTone = status === '已提交' ? 'good' : 'warn';
    return heading('客户订单详情',orderNo(plan.id),controls,badge(status,statusTone)) +
      panel('基础信息',fields([
        ['客户',customer,'wide'],['我方公司',state.company,'wide'],['创建方式','客户需求方案'],['运输类型','水运／件杂货'],
        ['来源需求编号',demandNo],['来源需求版本',version(plan.fromVersion)],['源订舱单号',sourceNo],
        ['来源方案号',planNo(plan.id)],['来源方案版本',version(versionAtOrder)],['订单状态',plan.order]
      ]),{controls:action('查看来源方案','view-plan','',dataId(plan.id))}) +
      panel('商品明细',productTable(plan.qty,'订单商品'),{isTable:true}) +
      panel('运输与商务',fields([
        ['线路',`${plan.origin} → ${plan.destination}`,'wide'],['LAYCAN',`${plan.laycanStart} 至 ${plan.laycanEnd}`,'wide'],['计划报价',`${plan.price} ${plan.currency}/吨`],
        ['客户合同',plan.sync === '已确认' ? 'CON202612110001' : '待签约']
      ])) + (plan.order === '提交失败'
        ? panel('提交结果',`<div class="alert bad">${reasons.orderFail}</div>${action('重试提交原订单','retry-order','primary',dataId(plan.id))}`)
        : '');
  }

  function renderShares() {
    const received = state.plans.filter((plan) => ['待股份确认','已确认'].includes(plan.sync) && plan.status !== '已作废');
    const chosen = received.find((plan) => plan.id === sharesId) ?? received[0];
    const details = panel('基本信息',fields([
      ['订舱单号',sourceNo],['委托方法人',customer,'wide'],['供应商商户',ownCompany,'wide'],['服务项','水运']
    ])) + panel('水运件杂要求',bookingFields()) + panel('商品信息',productTable(demandQty(),'订舱商品'),{isTable:true});
    return bookingShell({
      title:'服务要求',no:sourceNo,metadata:badge(version(state.pending || state.version)) +
        badge(state.pending ? '待接收' : '已接收',state.pending ? 'warn' : 'good'),
      view:sharesView,toggle:'shares-view',count:received.length,
      body:sharesView === 'plans' ? renderPlanWorkspace(received,chosen,true) : details,
      controls:action('查看 4PL 需求','plans')
    });
  }

  function render({ top = false, plans = false } = {}) {
    document.querySelectorAll('.rail nav button').forEach((button) => {
      if (button.dataset.action === screen) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    const screens = { list:renderList, detail:renderDetail, order:renderOrder, shares:renderShares };
    content.innerHTML = screens[screen]();
    if (top || plans) window.scrollTo(0,0);
  }

  function dialogMarkup(kind, title, subtitle, body, footer, { nav = '', form = '', data = '' } = {}) {
    const node = form ? 'form' : 'div';
    return `<${node} class="dialog-layout" ${form ? `id="${form}"` : ''} ${data}>
      <header class="dialog-head"><div><h2 id="${kind}-title">${esc(title)}</h2>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}</div>${action('关闭',`close-${kind}`)}</header>
      ${nav}<div class="dialog-body">${body}</div><footer class="dialog-foot">${footer}</footer></${node}>`;
  }

  function showDialog(target, html) {
    target.innerHTML = html;
    if (!target.open) target.showModal();
    target.querySelector('.dialog-body')?.scrollTo(0,0);
  }

  function closeDialogs() {
    if (modal.open) modal.close();
    if (drawer.open) drawer.close();
  }

  function openReceive() {
    const receiving = version(state.pending);
    const body = `<div class="alert info">${sourceNo}　·　接收需求 ${receiving}${state.version ? '，已关联方案和订单保留原来源版本。' : '，请选择 4PL 组织。'}</div><div class="grid">
      ${select('业务员','operator',['林敏','周立'],'林敏')}
      ${select('业务员部门','department',['国际物流部','运输运营部'],'国际物流部')}
      ${input('经营单位','companyUnit','国际物流事业部',{disabled:true})}
      ${select('核算组','account',['水运件杂组','运输运营组'],'水运件杂组')}
      ${input('业务员公司','employeeCompany','厦门建发股份有限公司',{disabled:true})}
      ${select('我方公司','ownCompany',[ownCompany,'厦门建发股份有限公司'],state.company)}
      </div>`;
    showDialog(modal,dialogMarkup('modal','接收租船订舱单',demandNo,body,
      action('取消','close-modal') + '<button class="btn primary" type="submit">确认接收</button>',{form:'receive-form'}));
  }

  function versionRows() {
    const rows = state.version === 2
      ? [['V2',badge('当前生效','good'),'100 吨',sourceNo],['V1',badge('历史版本'),'80 吨',sourceNo]]
      : state.pending === 2
        ? [['V2',badge('待接收','warn'),'100 吨',sourceNo],['V1',badge('当前生效','good'),'80 吨',sourceNo]]
        : [['V1',badge(state.pending ? '待接收' : '当前生效',state.pending ? 'warn' : 'good'),'80 吨',sourceNo]];
    return rows;
  }

  function versionTable(rows = versionRows()) {
    return table(['版本','状态','需求数量','来源单号'],rows,'需求版本');
  }

  function openHistory() {
    const rows = versionRows();
    const body = panel('需求版本',versionTable(rows),{isTable:true}) +
      (rows.length === 2 ? panel('商品数量变更',fields([['商品','花纹卷板'],['原需求数量','80 吨'],['新版需求数量','100 吨']])) : '') +
      panel('已关联方案',table(['方案号','来源需求版本','商品及数量'],state.plans.map((plan) => [planNo(plan.id),version(plan.fromVersion),`花纹卷板 ${plan.qty} 吨`]),'关联方案'),{isTable:true});
    drawer.classList.add('small');
    showDialog(drawer,dialogMarkup('drawer','查看历史版本',demandNo,body,action('关闭','close-drawer')));
  }

  function planNav() {
    return '<nav class="tabstrip drawer-nav" aria-label="方案表单区块">' +
      [['plan-source','来源'],['plan-goods','商品'],['plan-route','水运线路'],['plan-price','费用与商务'],['plan-sync','协同记录']]
        .map(([id,label]) => `<a href="#${id}" data-section="${id}">${label}</a>`).join('') + '</nav>';
  }

  function goodsEditor(plan, readOnly, editScope) {
    const disabled = readOnly || editScope;
    const qty = `<input aria-label="本次标准数量（吨）" class="control" name="qty" type="number" value="${plan.qty}" min="1" max="${remaining() + (plan.status === '已提交' ? plan.qty : 0)}" required${readOnly || editScope ? ' disabled' : ''}>`;
    const row = [tradeNo,'花纹卷板',`${demandQty()} 吨`,`${occupied()} 吨`,`${remaining()} 吨`,qty,'吨'];
    const details = `<div class="panel-body grid">${input('商品描述','cargoDescription',plan.cargoDescription,{disabled})}
      ${input('包装方式','packaging',plan.packaging,{disabled})}
      ${input('单件重量（吨）','pieceWeight',plan.pieceWeight,{type:'number',min:0,step:0.01,disabled})}
      ${input('溢装 / 短装','tolerance',plan.tolerance,{disabled})}
      ${input('提货商品','pickup',`花纹卷板 ${plan.qty} 吨`,{disabled:true})}
      ${input('目的点商品','dropoff',`花纹卷板 ${plan.qty} 吨`,{disabled:true})}</div>`;
    return table(['贸易合同号','来源商品','需求量','已覆盖','剩余量','本次标准数量','单位'],[row],'方案商品') + details;
  }

  function planSections(plan, readOnly, editScope) {
    const disabled = readOnly || editScope;
    const routeBody = `<div class="grid">${select('运输 / 装运类别','category',['水运／件杂货'],'水运／件杂货',true)}
      ${select('水运运输类型','transport',['海船运输','驳船运输'],plan.transport,disabled)}
      ${select('航运类型','shipping',['国际航运','内贸水运'],plan.shipping,disabled)}
      ${input('计划起运港','origin',plan.origin,{disabled,required:true})}
      ${input('装港码头','originTerminal',plan.originTerminal,{disabled})}
      ${input('计划目的港','destination',plan.destination,{disabled,required:true})}
      ${input('卸港码头','destinationTerminal',plan.destinationTerminal,{disabled})}
      ${select('运输条款','transportTerm',['港到港','港到门','门到港','门到门'],plan.transportTerm,disabled)}
      ${input('LAYCAN 开始','laycanStart',plan.laycanStart,{type:'date',disabled,required:true})}
      ${input('LAYCAN 结束','laycanEnd',plan.laycanEnd,{type:'date',disabled,required:true})}
      ${input('股份最迟装运日期','deadline',deadline,{disabled:true})}
      ${select('是否直航','direct',['是','否'],plan.direct,disabled)}
      ${select('是否含绑','lashing',['是','否'],plan.lashing,disabled)}
      ${select('是否 CQD','cqd',['是','否'],plan.cqd || '是',disabled)}
      <div id="cqd-rates" class="grid full"${plan.cqd === '否' ? '' : ' hidden'}>${input('装率（吨/天）','loadRate',plan.loadRate || '',{type:'number',min:1,disabled:disabled || plan.cqd !== '否',required:true})}
      ${input('卸率（吨/天）','unloadRate',plan.unloadRate || '',{type:'number',min:1,disabled:disabled || plan.cqd !== '否',required:true})}</div>
      ${input('船名 / MMSI','vessel',plan.vessel || '',{disabled})}
      ${input('佣金比例（%）','commission',plan.commission,{disabled})}
      ${input('订舱经理','bookingManager',plan.bookingManager,{disabled})}
      ${note('附加条款与备注','note',plan.note,readOnly)}
      </div>`;
    const price = `<div class="grid">
      ${select('开票要求','invoicing',['一票制（9点）','一票制（6点）','两票制','其他'],plan.invoicing,disabled)}
      ${select('运费条款','freightTerm',['FIO','FILO','FLT','LIFO'],plan.freightTerm,disabled)}
      ${input('运费账期（天）','paymentDays',plan.paymentDays,{type:'number',min:0,disabled})}
      ${input('费用科目','feeSubject','海运费',{disabled:true})}
      ${input('税率（%）','tax',plan.tax,{type:'number',min:0,step:0.1,disabled})}
      ${input('是否实报实销','pricingMode','否',{disabled:true})}
      ${input('含税运费单价','price',plan.price,{type:'number',min:0,step:0.01,disabled,required:true})}
      ${select('计费币种','currency',['USD','CNY'],plan.currency,disabled)}
      ${input('计费数量 / 单位','billingQty',`${plan.qty} 吨`,{disabled:true})}
      ${input('汇率','fx',plan.currency === 'CNY' ? '1.00' : plan.fx,{type:'number',min:0.01,step:0.01,disabled})}
      ${select('是否包干','package',['是','否'],plan.package,disabled)}
      ${select('方案须一并应用','applyTogether',['是','否'],plan.applyTogether,disabled)}
      ${input('本次原币金额','total',`${plan.qty * plan.price} ${plan.currency}`,{disabled:true})}
      ${input('是否生成放货通知单','releaseNote','否',{disabled:true})}
      ${input('是否自动下发任务','dispatch','否',{disabled:true})}
      </div>` + (readOnly ? table(['费用科目','税率','是否实报实销','计费单价','计费数量','原币金额','汇率','本位币金额'],
      [['海运费',`${esc(plan.tax)}%`,'否',`${plan.price} ${plan.currency}/吨`,`${plan.qty} 吨`,`${plan.qty * plan.price} ${plan.currency}`,plan.currency === 'USD' ? esc(plan.fx) : '1.00',`${(plan.qty * plan.price * (plan.currency === 'USD' ? Number(plan.fx) : 1)).toFixed(2)} CNY`]],'费用明细') : '');
    const history = plan.history.length ? table(['版本','处理结果','记录'],plan.history.map((item) =>
      [version(item.revision),badge(item.sync,'warn'),esc(item.failure || '—')]),'协同历史') : '';
    const sync = fields([
      ['方案协同状态',plan.sync],['股份物流方案号',['待股份确认','已确认'].includes(plan.sync) ? sharesNo(plan.id,plan.revision) : '—'],
      ['回传时间',plan.status === '已提交' ? submittedAt : '—'],['股份物流委托',plan.sync === '已确认' ? 'LRY202612110001' : '—'],
      ['签约附件',plan.sync === '已确认' ? 'signed-contract.pdf' : '—'],['方案附件','船东条款.pdf']
    ]) + history + (showOrder(plan) ? `<p style="margin-top:10px">对应客户订单　${action(orderNo(plan.id),'order','link',dataId(plan.id))}　${badge(plan.order,plan.order === '提交失败' ? 'bad' : 'good')}</p>` : '');
    return panel('来源与订舱要求',fields([
      ['客户需求单',demandNo],['来源需求版本',version(plan.fromVersion)],['股份订舱单',sourceNo],
      ['客户',customer],['我方公司',state.company],['供应商商户',ownCompany],
      ['股份要求线路',route,'wide'],['股份最迟装运日期',deadline],['船证要求','—'],['船龄要求','不超过 20 年'],['是否直航','是']
    ]),{id:'plan-source'}) + panel('商品与本次分配',goodsEditor(plan,readOnly,editScope),{
      id:'plan-goods',isTable:true,controls:disabled ? '' : action('选择需求商品','pick-goods')
    }) +
      panel('水运线路与船期',routeBody,{id:'plan-route',controls:'<span class="badge">水运 · 件杂货</span>'}) +
      panel('费用与商务',price,{id:'plan-price'}) + panel('协同、附件与关联单据',sync,{id:'plan-sync'});
  }

  function openPlan(id, mode) {
    const existing = get(id);
    const newId = Math.max(0,...state.plans.map((plan) => plan.id)) + 1;
    const plan = existing || makePlan(newId,remaining(),{status:'草稿',sync:'—',order:'—'});
    drawer.classList.remove('small');
    const readOnly = mode === 'view';
    const editScope = !readOnly && plan.status === '已提交';
    const title = readOnly ? '客户需求方案详情' : editScope ? '修改客户需求方案' : existing ? '编辑客户需求方案' : '发起客户需求方案';
    const subtitle = `${planNo(plan.id)} · ${version(plan.revision + (editScope ? 1 : 0))} · ${plan.status}`;
    let warning = '';
    if (plan.failure) warning = `<p class="alert bad" role="status">${esc(plan.failure)}</p>`;
    if (editScope) warning += '<p class="alert info">本次可修改方案备注。关联订单及其数量、线路和商务字段继续显示原提交值。</p>';
    let foot;
    if (readOnly) {
      const controls = [action('关闭','close-drawer')];
      if (plan.status === '已提交' && plan.failureType === 'rejected') controls.push(action('修改方案','edit-plan','primary',dataId(plan.id)));
      if (plan.status === '已提交' && plan.failureType === 'timeout') controls.push(action('重试回传','retry-sync','primary',dataId(plan.id)));
      if (plan.status === '已提交' && plan.order === '提交失败') controls.push(action('重试提交原订单','retry-order','',dataId(plan.id)));
      if (plan.status === '已提交' && plan.sync !== '已确认') controls.push(action('作废方案','void-plan','danger',dataId(plan.id)));
      foot = controls.join('');
    } else {
      foot = action('取消','close-drawer') + (editScope ? '' : '<button class="btn" type="submit" name="intent" value="draft" formnovalidate>保存草稿</button>') +
        '<button class="btn primary" type="submit" name="intent" value="submit">提交方案</button>';
    }
    showDialog(drawer,dialogMarkup('drawer',title,subtitle,warning + planSections(plan,readOnly,editScope),foot,
      {nav:planNav(),form:readOnly ? '' : 'plan-form',data:dataId(plan.id)}));
  }

  function openVoid(plan) {
    const body = `<div class="alert">作废成功后释放本方案的 ${plan.qty} 吨商品占用。方案和关联订单仍可查询。</div>` +
      fields([['方案号',planNo(plan.id)],['关联订单',showOrder(plan) ? orderNo(plan.id) : '—'],['作废后可安排',`${remaining() + plan.qty} 吨`]]) +
      '<div class="grid" style="margin-top:12px">' + note('作废原因','reason','本批安排取消。',false) + '</div>';
    showDialog(modal,dialogMarkup('modal','确认作废方案',planNo(plan.id),body,
      action('返回','close-modal') + '<button class="btn danger" type="submit">确认作废</button>',{form:'void-form',data:dataId(plan.id)}));
  }

  function pickGoods() {
    const quantity = drawer.querySelector('[name="qty"]');
    const goods = [
      '<label class="check"><input name="chosen" type="checkbox" aria-label="选择花纹卷板" checked></label>',
      '花纹卷板',tradeNo,`${demandQty()} 吨`,`${occupied()} 吨`,`${remaining()} 吨`
    ];
    const body = panel('当前生效版本 ' + version(state.version),table(['选择','商品','贸易合同号','需求量','已覆盖','剩余量'],[goods],'需求商品'),{isTable:true});
    showDialog(modal,dialogMarkup('modal','选择需求商品',demandNo,body,
      action('取消','close-modal') + '<button class="btn primary" type="submit">确认选择</button>',{form:'goods-form'}));
    modal.querySelector('[name="chosen"]').checked = Number(quantity.value) > 0;
  }

  function updatePlan(form, intent) {
    const id = Number(form.dataset.id);
    const current = get(id);
    const editScope = current?.status === '已提交';
    const formData = new FormData(form);
    if (intent === 'submit' && formData.get('laycanStart') > formData.get('laycanEnd')) {
      form.elements.laycanEnd.setCustomValidity('LAYCAN 结束日期应等于或晚于开始日期。');
      form.elements.laycanEnd.reportValidity();
      return;
    }
    const adjusted = Object.fromEntries(formData);
    const record = current || makePlan(id,remaining(),{status:'草稿',sync:'—',order:'—'});
    if (editScope) {
      record.history.push({revision:record.revision,sync:record.sync,failure:record.failure});
      record.revision += 1;
      record.note = adjusted.note;
    } else {
      for (const key of ['note','origin','destination','laycanStart','laycanEnd','currency','cqd','loadRate','unloadRate','vessel',
        'transport','shipping','originTerminal','destinationTerminal','direct','lashing','commission','bookingManager',
        'cargoDescription','packaging','pieceWeight','tolerance','transportTerm','invoicing','freightTerm','paymentDays','package','applyTogether','tax','fx']) {
        if (key in adjusted) record[key] = adjusted[key];
      }
      record.qty = Number(adjusted.qty) || 0;
      record.price = Number(adjusted.price) || 0;
    }
    if (!current) state.plans.push(record);
    if (intent === 'submit') {
      record.status = '已提交';
      if (!editScope) { record.order = '已提交'; record.orderSourceVersion = record.revision; }
      record.sync = state.paused ? '同步失败' : '待股份确认';
      record.failureType = state.paused ? 'paused' : '';
      record.failure = state.paused ? reasons.paused : '';
    }
    closeDialogs();
    screen = 'detail';
    demandView = 'plans';
    selectedPlanId = id;
    taskView = 'water';
    render({plans:true});
    if (intent === 'draft') announce('方案草稿已保存。');
    else if (editScope) announce('新版方案已提交并触发自动回传。');
    else announce('方案已提交。客户订单已自动生成并提交，方案已触发自动回传。');
  }

  const actions = {
    list() { closeDialogs(); screen = 'list'; render({top:true}); },
    detail() { closeDialogs(); screen = 'detail'; demandView = 'details'; render({top:true}); },
    plans() {
      closeDialogs();
      if (screen === 'order') selectedPlanId = orderId;
      screen = 'detail';
      demandView = 'plans';
      taskView = 'water';
      render({top:true});
    },
    order(button) {
      if (button.dataset.id) orderId = Number(button.dataset.id);
      closeDialogs();
      screen = 'order';
      render({top:true});
    },
    shares() {
      closeDialogs();
      screen = 'shares';
      sharesView = 'plans';
      taskView = 'water';
      render({top:true});
    },
    'demand-view'(button) {
      demandView = button.dataset.view;
      render({top:true});
      content.querySelector('[data-action="demand-view"][aria-pressed="true"]').focus({preventScroll:true});
    },
    'shares-view'(button) {
      sharesView = button.dataset.view;
      render({top:true});
      content.querySelector('[data-action="shares-view"][aria-pressed="true"]').focus({preventScroll:true});
    },
    'select-demand-plan'(button) {
      selectedPlanId = Number(button.dataset.id);
      taskView = 'water';
      render();
      content.querySelector('[data-action="select-demand-plan"][aria-pressed="true"]').focus({preventScroll:true});
    },
    'select-shares-plan'(button) {
      sharesId = Number(button.dataset.id);
      taskView = 'water';
      render();
      content.querySelector('[data-action="select-shares-plan"][aria-pressed="true"]').focus({preventScroll:true});
    },
    'task-view'(button) {
      taskView = button.dataset.view;
      render();
      content.querySelector('[data-action="task-view"][aria-pressed="true"]').focus({preventScroll:true});
    },
    reset() { seed(scenario.value,true); },
    'clear-query'() { filters = {no:'',source:'',progress:'',status:'全部'}; render(); },
    'status-filter'(button) { filters.status = button.dataset.status; render(); },
    'close-modal'() { modal.close(); },
    'close-drawer'() { drawer.close(); },
    receive() { if (state.pending) openReceive(); },
    history() { openHistory(); },
    'add-plan'() {
      if (!canCreate()) return;
      if (!remaining()) { announce('当前需求已全部覆盖。作废释放占用后可继续拆分。'); return; }
      openPlan(0,'edit');
    },
    'pick-goods'() { pickGoods(); },
    'view-plan'(button) { openPlan(button.dataset.id,'view'); },
    'edit-plan'(button) { openPlan(button.dataset.id,'edit'); },
    'retry-sync'(button) {
      const plan = get(button.dataset.id);
      if (!plan || plan.failureType !== 'timeout') return;
      plan.sync = '待股份确认';
      plan.failureType = '';
      plan.failure = '';
      const wasOpen = drawer.open;
      render({plans:screen === 'detail' && !wasOpen});
      if (wasOpen) openPlan(plan.id,'view');
      announce('同一版本回传成功，等待股份确认。');
    },
    'retry-order'(button) {
      const plan = get(button.dataset.id);
      if (!plan || plan.order !== '提交失败') return;
      plan.order = '已提交';
      const wasOpen = drawer.open;
      render({plans:screen === 'detail' && !wasOpen});
      if (wasOpen) openPlan(plan.id,'view');
      announce(`原订单 ${orderNo(plan.id)} 已提交。`);
    },
    'void-plan'(button) { openVoid(get(button.dataset.id)); }
  };

  document.addEventListener('click',(event) => {
    const anchor = event.target.closest('[data-section]');
    if (anchor) {
      event.preventDefault();
      drawer.querySelector('#' + anchor.dataset.section)?.scrollIntoView({block:'start'});
      return;
    }
    const button = event.target.closest('button[data-action]');
    if (button) actions[button.dataset.action]?.(button);
  });

  document.addEventListener('submit',(event) => {
    const form = event.target;
    event.preventDefault();
    if (form.id === 'query-form') {
      const next = new FormData(form);
      filters = { ...filters, no:next.get('no').trim(),source:next.get('source').trim(),progress:next.get('progress') === '全部' ? '' : next.get('progress') };
      render();
    } else if (form.id === 'receive-form') {
      state.version = state.pending;
      state.pending = 0;
      state.company = form.elements.ownCompany.value;
      closeDialogs();
      render({top:true});
      announce(`已接收，${version(state.version)} 生效。`);
    } else if (form.id === 'plan-form') {
      updatePlan(form,event.submitter?.value ?? 'submit');
    } else if (form.id === 'goods-form') {
      const picked = form.elements.chosen.checked;
      const quantity = drawer.querySelector('[name="qty"]');
      quantity.value = picked ? Number(quantity.value) || remaining() : '';
      quantity.dispatchEvent(new Event('input',{bubbles:true}));
      modal.close();
      quantity.focus();
    } else if (form.id === 'void-form') {
      const plan = get(form.dataset.id);
      if (!form.elements.reason.value.trim()) {
        form.elements.reason.setCustomValidity('请填写作废原因。');
        form.elements.reason.reportValidity();
        return;
      }
      plan.status = '已作废';
      plan.history.push({revision:plan.revision,sync:'已作废',failure:form.elements.reason.value.trim()});
      closeDialogs();
      screen = 'detail';
      demandView = 'plans';
      render({plans:true});
      announce(`方案已作废，释放 ${plan.qty} 吨占用。`);
    }
  });

  document.addEventListener('input',(event) => {
    const field = event.target;
    if (['laycanStart','laycanEnd'].includes(field.name)) field.form.elements.laycanEnd.setCustomValidity('');
    if (field.name === 'reason') field.setCustomValidity('');
    const form = field.closest('#plan-form');
    if (form && ['qty','price','currency'].includes(field.name)) {
      form.elements.total.value = `${(Number(form.elements.qty.value) * Number(form.elements.price.value)).toFixed(2)} ${form.elements.currency.value}`;
      if (field.name === 'qty') {
        form.elements.billingQty.value = `${Number(field.value)} 吨`;
        form.elements.pickup.value = `花纹卷板 ${Number(field.value)} 吨`;
        form.elements.dropoff.value = form.elements.pickup.value;
      }
    }
  });

  document.addEventListener('change',(event) => {
    const field = event.target;
    if (field === scenario) { seed(field.value); return; }
    if (field.name === 'department') {
      field.form.elements.companyUnit.value = field.value === '国际物流部' ? '国际物流事业部' : '运输事业部';
      field.form.elements.account.value = field.value === '国际物流部' ? '水运件杂组' : '运输运营组';
    }
    if (field.name === 'cqd') {
      const rates = drawer.querySelector('#cqd-rates');
      rates.hidden = field.value !== '否';
      rates.querySelectorAll('input').forEach((item) => { item.disabled = rates.hidden; });
    }
  });

  seed('partial');
})();
