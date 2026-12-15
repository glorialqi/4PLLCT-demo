(function () {
  'use strict';

  const versions = window.CustomerOrderVersions;
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const display = (value) => escape(value === '' ? '—' : value);
  const versionLabel = (record) => 'V' + record.orderVersion + ' · ' + record.status;
  const serviceLabel = (route, index) => route.no || route.code || '服务要求 ' + (index + 1);
  const organizationFields = [
    ['业务员', 'sales'], ['部门', 'department'], ['核算组', 'accountingGroup'], ['公司', 'company'], ['经营单位', 'businessUnit']
  ];
  const basicFields = [
    ['客户', 'customer'], ['客户结算抬头', 'settlementHeader'], ['客户类型', 'customerType'],
    ['内部客户所属经营单位', 'principalOrg'], ['内部客户所属部门'],
    ['客户联系人', 'contact'], ['客户联系人电话', 'phone'], ['客户联系人邮箱', 'email'],
    ['业务类型', 'businessType'], ['业务日期', 'businessDate'], ['关联物流项目', 'projectNo'],
    ['客户单号', 'consignments'], ['贸易条款', 'tradeTerm'], ['服务范围', 'serviceScope'],
    ['是否指定运输方式'], ['订单备注', 'remark']
  ];
  const routeFields = [
    ['运输类型', 'type'], ['装运类别', 'shipmentCategory'], ['航运类型', 'shippingType'],
    ['起运地', 'origin'], ['目的地', 'destination'], ['起运港', 'originPort'], ['目的港', 'destinationPort'],
    ['起运地区', 'originRegion'], ['目的地区', 'destinationRegion'], ['起运地类型', 'originType'], ['目的地类型', 'destinationType'],
    ['起运港码头', 'originTerminal'], ['目的港码头', 'destinationTerminal'], ['起运地详细地址', 'originDetail'], ['目的地详细地址', 'destinationDetail'],
    ['起运联系人', 'originContact'], ['起运联系方式', 'originContactPhone'], ['到达联系人', 'destinationContact'], ['到达联系方式', 'destinationContactPhone'],
    ['装货条款', 'loadingTerms'], ['卸货条款', 'dischargeTerms'], ['起运服务条款', 'originServiceTerms'], ['目的地服务条款', 'destinationServiceTerms'],
    ['最晚装运日期', 'latestShipmentDate'], ['最迟到达日期', 'latestArrival'], ['预计发运时间', 'expectDispatch'], ['预计离港时间', 'etd'], ['预计到港时间', 'eta'],
    ['是否CQD', 'isCqd'], ['是否直航', 'directSailing'], ['是否含绑', 'containsLashing'], ['船证要求', 'vesselCertificate'], ['船龄要求', 'vesselAge'],
    ['laycan 开始日期', 'laycanStart'], ['laycan 结束日期', 'laycanEnd'], ['附件条款', 'attachmentTerms'], ['订舱备注', 'bookingRemarks'],
    ['佣金比例 (%)', 'commissionRate'], ['其他特殊要求', 'specialNotes'], ['邮件接收人及邮箱', 'mailRecipients'],
    ['物流供应商', 'supplier'], ['订舱负责人', 'bookingManager'], ['订舱方式', 'bookingMethod'], ['揽货方式', 'solicitationMethod'],
    ['拆分方式', 'splitMode'], ['装箱方式', 'packingMethod'], ['操作要求', 'operationRequirements'], ['航空线路', 'airRoute'], ['我司分单号', 'airInternalOrderNo'],
    ['航司主单号', 'airlineMasterNo'], ['客户分单号', 'customerOrderNo'], ['收货人', 'consignee'],
    ['代理', 'agent'], ['代理代号', 'agentCode'], ['代理业务员', 'agentSalesperson'],
    ['收货地', 'receivingPlace'], ['收货地区', 'receivingRegion'], ['收货详细地址', 'receivingDetail'],
    ['交货地', 'deliveryPlace'], ['交货地区', 'deliveryRegion'], ['交货详细地址', 'deliveryDetail']
  ];
  const partyFields = [
    ['发货人', 'shipperName'], ['收货人', 'consigneeName'], ['通知人', 'notifyName'],
    ['发货人信息', 'shipperInfo'], ['收货人信息', 'consigneeInfo'], ['通知人信息', 'notifyInfo']
  ];
  const productColumns = [
    ['商品分类', 'name', 'wide'], ['商品描述', 'description', 'wide'], ['件数', 'pieceCount'], ['件数单位', 'pieceCountUnit'],
    ['毛重', 'grossWeight'], ['毛重单位', 'grossWeightUnit'], ['体积', 'volume'], ['体积单位', 'volumeUnit'],
    ['标准数量', 'standardQty'], ['标准单位', 'standardUnit'], ['包装数量', 'packageQuantity'], ['包装单位', 'packageUnit'],
    ['溢装率 (%)', 'overRate'], ['短装率 (%)', 'underRate'], ['货值单价', 'goodsValueUnitPrice'],
    ['货值金额', 'goodsValueAmount'], ['货值币种', 'goodsValueCurrency'], ['商品英文名', 'englishName', 'wide'],
    ['贸易合同号', 'tradeContractNo', 'wide'], ['贸易合同类型', 'tradeContractType'],
    ['单件重量描述', 'pieceWeight'], ['规格尺寸', 'specDimensions'], ['层高描述', 'heightDescription'], ['货物描述', 'cargoDescription']
  ];
  const linkedProductColumns = [
    ...productColumns,
    ['来源服务要求', 'linkedService', 'wide'], ['计费数量', 'billedQty'], ['计费单位', 'billedUnit']
  ];
  const feeColumns = [
    ['费用信息', [['费用科目', 'feeItem'], ['结算对象', 'settlementObject'], ['服务要求', 'service']]],
    ['计费信息', [['计费数量', 'quantity', 'unit'], ['计费单价(含税)', 'unitPrice', 'currency'], ['税率 (%)', 'taxRate'], ['PP/CC', 'ppcc'], ['柜型', 'containerType']]],
    ['金额', [['原币金额(含税)', 'originalAmount', 'currency'], ['汇率', 'exchangeRate'], ['本位币金额(含税)', 'localAmount']]],
    ['其他信息', [['发票类型', 'invoiceType'], ['是否实际采购', 'actualProcurement'], ['备注', 'remark']]]
  ];
  const contractFields = [
    ['CRM合同号', 'no'], ['合同版本', 'version'], ['合同状态', 'status'], ['是否创建合同', 'createContract', { y: '是', n: '否' }],
    ['合同正文类型', 'bodyType', { system_auto_generate: '系统自动生成', manual_upload: '手动上传' }],
    ['签约方式', 'signMethod', { elb: 'E建签签约', offline: '线下签约', no_sign: '无需签署' }],
    ['签约日期', 'signDateTop'], ['审批通过后自动执行正本回收', 'reclaim', { y: '是', n: '否' }],
    ['受托方联系人', 'counterpartyName'], ['受托方联系方式', 'counterpartyPhone'], ['受托方邮寄地址', 'counterpartyAddress'], ['受托方邮箱', 'counterpartyEmail'],
    ['司法管辖', 'jurisdiction'], ['法院/商事仲裁', 'court'], ['我司签约公司', 'ourCompany'],
    ['印章名称（供应商）', 'supplierSealName'], ['签约授权人', 'ourSigner'], ['是否指定盖章关键字', 'supplierNeedKey', { y: '是', n: '否' }]
  ];
  const changeLabels = { before: '变更前', changed: '变更', added: '新增', removed: '删除' };

  let drawer;
  let trigger;
  let orderNo;

  function fieldValue(value) {
    if (value == null || value === '—' || value === '--') return '';
    if (!Array.isArray(value)) return String(value);
    return value.map((item) => item && typeof item === 'object' ? [item.name, item.email].filter(Boolean).join(' ') : item).join('、');
  }

  function compareFields(fields, before, after) {
    return fields.flatMap(([name, key, labels]) => {
      const valueOf = (record) => {
        const value = record[key] ?? record.formFields?.[name];
        return fieldValue(labels?.[value] ?? value);
      };
      const oldValue = valueOf(before);
      const newValue = valueOf(after);
      return oldValue === newValue ? [] : [[name, oldValue, newValue]];
    });
  }

  function fieldTable(title, rows, active, pending) {
    if (!rows.length) return '';
    return '<div class="new-version-table-wrap"><table class="new-version-compare-table" aria-label="' + escape(title) + '">' +
      '<thead><tr><th scope="col" class="field-col">字段</th><th scope="col">变更前（' + escape(versionLabel(active)) +
      '）</th><th scope="col">变更后（' + escape(versionLabel(pending)) + '）</th></tr></thead><tbody>' +
      rows.map(([field, before, after]) => '<tr><th scope="row">' + display(field) + '</th><td>' + display(before) + '</td><td>' + display(after) + '</td></tr>').join('') +
      '</tbody></table></div>';
  }

  function section(title, content) {
    return content ? '<section class="new-version-compare-section"><h3 class="new-version-compare-title">' + escape(title) + '</h3>' + content + '</section>' : '';
  }

  function pairs(before, after) {
    return [...new Set([...before.keys(), ...after.keys()])].map((key) => [before.get(key), after.get(key)]);
  }

  function routeSection(active, pending) {
    const routes = (record) => new Map((record.routeState?.routes || []).map((route) => [route.id, route]));
    const oldProducts = linkedProductsByRoute(active);
    const newProducts = linkedProductsByRoute(pending);
    const orderedRoutes = pairs(routes(active), routes(pending)).map(([before, after], index) => ({
      before, after, id: (after || before).id, title: serviceLabel(after || before, index)
    })).sort((a, b) => a.title.localeCompare(b.title, 'zh-CN', { numeric: true }));
    const services = orderedRoutes.map(({ before, after, id, title }) => {
      const routeTable = fieldTable(title + ' · 运输要求', [
        ...compareFields(routeFields, before || {}, after || {}),
        ...compareFields(partyFields, before?.parties || {}, after?.parties || {})
      ], active, pending);
      const productTable = listTable(title + ' · 关联订单商品', linkedProductColumns,
        oldProducts.get(id) || new Map(), newProducts.get(id) || new Map(), active, pending, { flat: true });
      if (!routeTable && !productTable) return '';
      return '<section class="new-version-service"><h4>' + escape(title) + '</h4>' +
        (routeTable ? '<h5>运输要求</h5>' + routeTable : '') +
        (productTable ? '<h5>关联订单商品</h5>' + productTable : '') + '</section>';
    }).join('');
    return section('运输服务要求', services);
  }

  function orderProducts(record) {
    const products = record.routeState?.orderProducts ?? versions.itemRows(record).filter(({ item }) => !item.linkedRouteId).map(({ item }) => item);
    return new Map(products.map((item) => [item.sourceProductId || item.id, item]));
  }

  function linkedProductsByRoute(record) {
    const products = orderProducts(record);
    const rows = versions.itemRows(record);
    const serviceItems = new Map(rows.map((row) => [row.key, row]));
    const byRoute = new Map();
    rows.forEach(({ item, key, routeId }) => {
      const linked = serviceItems.get(item.linkedRouteId + ':' + item.linkedItemId);
      const source = linked?.item || item;
      const product = products.get(source.sourceProductId || source.id) || source;
      if (!byRoute.has(routeId)) byRoute.set(routeId, new Map());
      byRoute.get(routeId).set(key, {
        ...product, linkedService: linked?.service,
        standardQty: item.linkedQty ?? item.standardQty ?? product.standardQty,
        standardUnit: item.standardUnit || product.standardUnit,
        pieceCount: item.pieceCount ?? product.pieceCount,
        pieceCountUnit: item.pieceCountUnit || product.pieceCountUnit,
        grossWeight: item.grossWeight ?? product.grossWeight,
        grossWeightUnit: item.grossWeightUnit || product.grossWeightUnit,
        volume: item.volume ?? product.volume,
        volumeUnit: item.volumeUnit || product.volumeUnit,
        billedQty: item.billedQty, billedUnit: item.billedUnit
      });
    });
    return byRoute;
  }

  function fees(record, key) {
    const routes = new Map((record.routeState?.routes || []).map((route, index) => [route.id, serviceLabel(route, index)]));
    return new Map((record.routeState?.[key] || []).map((fee) => [fee.id, {
      ...fee, service: (fee.routeIds || []).map((id) => routes.get(id) || id).join('、')
    }]));
  }

  function rowValues(row, columns, flat) {
    return columns.map((column) => (flat ? [column] : column[1]).map(([, key, unit]) => {
      const value = fieldValue(row[key]);
      return flat || !value || !unit ? value : [value, fieldValue(row[unit])].filter(Boolean).join(' ');
    }));
  }

  function listTable(title, columns, before, after, active, pending, { flat = false } = {}) {
    const rows = pairs(before, after).flatMap(([oldRow, newRow]) => {
      const previous = oldRow && rowValues(oldRow, columns, flat);
      const next = newRow && rowValues(newRow, columns, flat);
      const change = previous && next
        ? previous.map((values, index) => values.map((value, field) => value !== next[index][field]))
        : null;
      if (change && !change.some((values) => values.includes(true))) return [];
      const row = (values, record, type) => {
        const cells = columns.map(([, fields], index) => {
          if (flat) {
            const changed = change?.[index][0] ? ' class="new-version-flat-change"' : '';
            return '<td' + changed + '>' + display(values[index][0]) + '</td>';
          }
          const lines = fields.map(([name], field) => {
            const value = values[index][field];
            const changed = change?.[index][field];
            if (!value && !changed) return '';
            return '<div' + (changed ? ' class="new-version-value-changed"' : '') + '><dt>' + escape(name) + '</dt><dd>' + display(value) + '</dd></div>';
          }).join('');
          return '<td>' + (lines ? '<dl class="new-version-cell">' + lines + '</dl>' : '—') + '</td>';
        }).join('');
        const versionCell = '<span class="new-version-version-chip">' + escape(versionLabel(record)) + '</span>';
        const changeCell = '<span class="new-version-change-tag is-' + type + '">' + changeLabels[type] + '</span>';
        return '<tr' + (record === pending ? ' class="is-new-version"' : '') + '><th scope="row">' + versionCell +
          (flat ? '</th><td>' + changeCell + '</td>' : '<br>' + changeCell + '</th>') + cells + '</tr>';
      };
      return [
        previous && row(previous, active, next ? 'before' : 'removed'),
        next && row(next, pending, previous ? 'changed' : 'added')
      ].filter(Boolean);
    });
    if (!rows.length) return '';
    const classes = 'new-version-compare-table new-version-detail-table' + (flat ? ' new-version-flat-table' : '');
    const leadingHeaders = flat ? '<th scope="col">版本</th><th scope="col">变更类型</th>' : '<th scope="col">版本 / 变更</th>';
    return '<div class="new-version-table-wrap" tabindex="0" role="region" aria-label="' + escape(title) +
      '"><table class="' + classes + '" aria-label="' + escape(title) + '"><thead><tr>' + leadingHeaders +
      columns.map(([name, , width]) => '<th scope="col"' + (width === 'wide' ? ' class="new-version-wide-col"' : '') + '>' + escape(name) + '</th>').join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }

  function close() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    trigger?.focus();
  }

  function showError(message) {
    const alert = drawer.querySelector('.new-version-error');
    alert.hidden = !message;
    alert.textContent = message;
    if (message) alert.focus();
  }

  function render({ active, pending }) {
    drawer.querySelector('#newVersionDrawerCaption').textContent = [
      orderNo, pending.versionSourceType === 'SSP' ? '来源系统 SSP' : pending.versionSourceType,
      pending.versionSourceType === 'SSP' && pending.submittedAt && '版本下发时间 ' + pending.submittedAt
    ].filter(Boolean).join(' · ');
    drawer.querySelector('#newVersionBefore').textContent = '变更前（' + versionLabel(active) + '）';
    drawer.querySelector('#newVersionAfter').textContent = '变更后（' + versionLabel(pending) + '）';
    const scalarSection = (title, rows) => section(title, fieldTable(title, rows, active, pending));
    const compareList = (title, columns, records, options) => section(title,
      listTable(title, columns, records(active), records(pending), active, pending, options));
    drawer.querySelector('#newVersionDrawerBody').innerHTML = [
      scalarSection('组织信息', compareFields(organizationFields, active, pending)),
      scalarSection('基础信息', compareFields(basicFields, active, pending)),
      compareList('商品明细', productColumns, orderProducts, { flat: true }),
      routeSection(active, pending),
      compareList('业务预估应收费用列表', feeColumns, (record) => fees(record, 'estimatedReceivables')),
      compareList('业务预估应付费用列表', feeColumns, (record) => fees(record, 'estimatedPayables')),
      scalarSection('合同信息', compareFields(contractFields,
        { ...active.contract, formFields: active.formFields }, { ...pending.contract, formFields: pending.formFields }))
    ].join('') || '<p class="new-version-empty">当前生效版与修改单的内容一致。</p>';
    const submit = drawer.querySelector('#submitNewVersionBtn');
    const editable = !active.isPaused && !pending.isPaused && ['创建', '驳回'].includes(pending.status);
    submit.hidden = !editable || !versions.canSubmit();
    submit.dataset.version = pending.orderVersion;
    const edit = drawer.querySelector('#editNewVersionBtn');
    edit.hidden = !editable || !(pending.versionSourceType === '手动创建' ? versions.canMaintain() : versions.canSubmit());
    edit.href = modificationUrl(pending.orderVersion).href;
    submit.closest('footer').hidden = submit.hidden && edit.hidden;
  }

  function modificationUrl(version) {
    const current = new URLSearchParams(location.search);
    const url = new URL('customer-order-detail-prototype.html', location.href);
    url.search = new URLSearchParams({
      no: orderNo, maintenance: '1', version,
      from: current.get('view') === 'tracking' ? 'customer-order-tracking' : current.get('from') || 'customer-order-list'
    });
    if (window.self !== window.top || current.get('embed') === '1') url.searchParams.set('embed', '1');
    return url;
  }

  function submitVersion(event) {
    const button = event.currentTarget;
    if (button.hidden || button.disabled) return;
    button.disabled = true;
    const version = button.dataset.version;
    const error = versions.edit(orderNo, version, {}, null, true);
    if (error) {
      button.disabled = false;
      showError(error);
      return;
    }
    close();
    const url = modificationUrl(version);
    url.searchParams.set('versionSubmitted', '1');
    location.assign(url.href);
  }

  function createDrawer() {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="merge-drawer-backdrop" id="newVersionDrawer" hidden>
        <aside class="merge-drawer new-version-drawer" role="dialog" aria-modal="true" aria-labelledby="newVersionDrawerTitle" aria-describedby="newVersionDrawerCaption">
          <header class="merge-drawer-head">
            <div><h2 class="merge-drawer-title" id="newVersionDrawerTitle">查看新版本</h2>
              <span class="new-version-drawer-caption" id="newVersionDrawerCaption"></span></div>
            <button class="merge-drawer-close" id="newVersionDrawerClose" type="button" aria-label="关闭新版本">×</button>
          </header>
          <div class="merge-drawer-body">
            <p class="new-version-compare-versions"><span id="newVersionBefore"></span><span aria-hidden="true">→</span><span id="newVersionAfter"></span></p>
            <p class="new-version-error" role="alert" tabindex="-1" hidden></p>
            <div id="newVersionDrawerBody"></div>
          </div>
          <footer class="merge-drawer-foot new-version-drawer-foot">
            <a class="btn outline-primary" id="editNewVersionBtn">打开修改单</a>
            <button class="btn primary" id="submitNewVersionBtn" type="button">提交</button>
          </footer>
        </aside>
      </div>`);
    drawer = document.getElementById('newVersionDrawer');
    drawer.querySelector('#newVersionDrawerClose').addEventListener('click', close);
    drawer.addEventListener('click', (event) => { if (event.target === drawer) close(); });
    drawer.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      const focusable = [...drawer.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')].filter((item) => item.getClientRects().length);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (document.activeElement !== (event.shiftKey ? first : last)) return;
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    });
    drawer.querySelector('#submitNewVersionBtn').addEventListener('click', submitVersion);
  }

  function open(order, source) {
    const comparison = order?.no && versions.comparison(order.no);
    if (!comparison) return;
    if (!drawer) createDrawer();
    orderNo = order.no;
    trigger = source;
    drawer.querySelector('#submitNewVersionBtn').disabled = false;
    render(comparison);
    drawer.hidden = false;
    drawer.querySelector('.merge-drawer-body').scrollTop = 0;
    drawer.querySelector('#newVersionDrawerClose').focus();
    if (comparison.pending.reviewError) showError(comparison.pending.reviewError);
    else showError('');
  }

  function refresh(no) {
    if (!drawer || drawer.hidden || no !== orderNo) return;
    const comparison = versions.comparison(no);
    if (comparison) render(comparison);
    else close();
  }

  window.addEventListener('customer-order-version-change', (event) => refresh(event.detail));
  window.addEventListener('storage', (event) => {
    if (event.key === versions.prefix + orderNo) refresh(orderNo);
  });
  window.CustomerOrderNewVersion = { open };
})();
