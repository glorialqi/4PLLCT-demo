(function () {
  'use strict';

  const companyOptions = [
    '厦门建发生生物流有限公司',
    '厦门建发物流有限公司',
    '厦门建发亚投新能源物流有限公司',
    '建发物流（上海）有限公司'
  ];
  const receiptKey = (no) => 'ct:customerDemandReceipt:' + no;
  const recordPrefix = 'ct:customerDemand:';
  const planSourceType = '客户需求方案';

  function bookingSourceNo(system, no) {
    return system === 'SSP' ? String(no || '').replace(/^LR(?=\d+$)/, 'LSR') : no;
  }

  function bookingVersionLabel(version) {
    return /^V\d+$/.test(version) ? version + '.0' : version;
  }

  function selectionValues(value) {
    return Array.isArray(value) ? value : String(value || '').split('、').filter(Boolean);
  }

  function isWaterBreakbulk(transportTypes, shippingCategories) {
    return selectionValues(transportTypes).includes('水运')
      && selectionValues(shippingCategories).some((category) => category === '件杂' || category === '件杂货');
  }

  function planMetrics(lines, plans) {
    const allocations = plans.filter((plan) => plan.status === '已提交').flatMap((plan) => plan.products);
    return lines.map((line) => {
      const covered = allocations.filter((product) => product.lineId === line.id)
        .reduce((sum, product) => sum + Number(product.qty), 0);
      return { ...line, covered, remaining: Math.max(0, Number((line.qty - covered).toFixed(6))) };
    });
  }

  function planProgress(lines) {
    if (!lines.some((line) => line.covered > 0)) return 'none';
    if (lines.some((line) => line.remaining > 0)) return 'partial';
    return 'complete';
  }

  function planDefaults(source) {
    return {
      transport: '海船运输', shipping: '国际航运', origin: source.origin || '', destination: source.destination || '',
      originTerminal: source.originTerminal || '', destinationTerminal: source.destinationTerminal || '',
      direct: source.direct || '否', commission: source.commission ?? '', term: '港到港',
      cqd: '是', lashing: '否', freightTerm: 'FIO', invoicing: '一票制', currency: 'CNY',
      fx: 1, tax: 9, paymentDays: 30, package: '是', applyTogether: '否'
    };
  }

  function planFees(plan) {
    const fields = plan.fields;
    if (fields.price === '' || fields.price == null) return [];
    const byUnit = new Map();
    plan.products.forEach((item) => byUnit.set(item.unit, (byUnit.get(item.unit) || 0) + item.qty));
    const exchangeRate = fields.currency === 'CNY' ? 1 : Number(fields.fx);
    return Array.from(byUnit, ([unit, quantity], index) => {
      const originalAmount = Number((quantity * fields.price).toFixed(2));
      return {
        id: 'FEE-' + plan.no + '-' + (index + 1), routeIds: ['R-' + plan.no], feeItem: '海运费',
        unitPrice: Number(fields.price), quantity, unit, currency: fields.currency, taxRate: Number(fields.tax),
        exchangeRate, originalAmount, localAmount: Number((originalAmount * exchangeRate).toFixed(2)),
        settlementObject: plan.source.customer, actualProcurement: '否'
      };
    });
  }

  function createPlanOrder(row, plan, status = '待审核', orderNo = 'FCO' + plan.no.slice(4)) {
    const products = plan.products.map((product) => ({
      ...product, id: product.lineId, sourceProductId: product.lineId, standardQty: product.qty,
      standardUnit: product.unit, cargoDescription: product.description || '', grossWeight: product.unit === '吨' ? product.qty : 0,
      grossWeightUnit: '吨', pieceCount: product.packageQuantity, pieceCountUnit: product.packageUnit,
      englishName: product.nameEn || '', pieceWeight: product.pieceWeightDescription || ''
    }));
    const fields = plan.fields;
    const units = new Set(products.map((product) => product.standardUnit));
    const total = products.reduce((sum, product) => sum + product.standardQty, 0);
    const quantities = [...units].map((unit) =>
      products.filter((product) => product.standardUnit === unit).reduce((sum, product) => sum + product.standardQty, 0) + ' ' + unit
    ).join(' / ');
    const route = {
      ...plan.source.transport,
      id: 'R-' + plan.no, type: '水运', shipmentCategory: '件杂', shippingType: fields.shipping,
      originPort: fields.origin, destinationPort: fields.destination,
      originTerminal: fields.originTerminal, destinationTerminal: fields.destinationTerminal,
      laycanStart: fields.laycanStart, laycanEnd: fields.laycanEnd, latestShipmentDate: plan.source.latestShipmentDate,
      directSailing: fields.direct, commissionRate: fields.commission, dischargeTerms: plan.source.dischargeTerms,
      vesselCertificate: plan.source.vesselCertificate, vesselAge: plan.source.vesselAge,
      isCqd: fields.cqd, containsLashing: fields.lashing, bookingManager: fields.bookingManager,
      freightTerms: fields.freightTerm, freightCreditDays: fields.paymentDays,
      attachmentTerms: (fields.attachments || []).join('、'),
      bookingRemarks: fields.note, specialNotes: fields.cargoNotes, operationRequirements: [], items: products
    };
    const org = plan.source.org || {};
    const record = {
      no: orderNo, orderVersion: '1.0', status, orderConfirmationStatus: status === '已完结' ? '已确认' : '未确认',
      creationType: planSourceType, sourceType: planSourceType, versionSourceType: planSourceType,
      creationSourceNo: plan.no, sourceNo: plan.no, sourcePlanNo: plan.no, sourcePlanVersion: plan.version,
      demandNo: row.demandNo, demandVersion: plan.demandVersion, bookingSourceNo: plan.source.no,
      customer: plan.source.customer, customerType: row.customerType || '内部客户',
      principalOrg: plan.source.customerBusinessUnit, settlementHeader: plan.source.customer, ourCompany: plan.source.company,
      goods: products.map((product) => product.name).join('、'), orderGoodsQuantity: total, total: quantities,
      generatedLogisticsDemandQuantity: status === '已完结' ? total : 0,
      origin: fields.origin, destination: fields.destination, businessType: row.bizType, transportType: '水运', loadType: '件杂',
      contact: row.contact, phone: plan.source.phone, email: plan.source.email, projectNo: row.upstreamDemand,
      sales: org.salesperson, department: org.department, businessUnit: org.businessUnit,
      accountingGroup: org.accountingGroup, company: org.salesmanCompany, businessDate: plan.source.businessDate,
      consignments: [row.demandNo], tradeTerm: plan.source.tradeTerms, remark: fields.note,
      creator: org.salesperson || '系统', createdAt: plan.submittedAt, serviceScope: ['运输'],
      routeState: { orderProducts: products, routes: [route], serviceScope: ['运输'], estimatedReceivables: planFees(plan), estimatedPayables: [] },
      contract: status === '已完结'
        ? { ...plan.source.contract, no: 'CRM-' + orderNo.slice(3), status: '已生效', version: 'V1.0' }
        : { ...plan.source.contract, status: '未生成' }
    };
    return { id: orderNo, status: '已提交', products: plan.products, record };
  }

  function listBookingPlanReceipts() {
    return makeRows().flatMap((row) => row.plans.filter((plan) => plan.sharesNo).map((plan) => ({
      no: plan.sharesNo, sourcePlanNo: plan.no, sourcePlanVersion: plan.version, sourcePlanStatus: plan.status,
      demandNo: row.demandNo, demandVersion: plan.demandVersion,
      orderNo: plan.order?.id, orderStatus: plan.order?.record?.status,
      sourceNo: plan.source.no, customer: plan.source.customer, serviceScope: ['运输'],
      arrangementStatus: plan.syncState,
      canDecide: canEditBookingPlans(row) && plan.status === '已提交' && plan.syncState === '待应用',
      reason: plan.reason,
      products: (plan.order?.record || plan.orderFields).routeState.orderProducts,
      routes: (plan.order?.record || plan.orderFields).routeState.routes,
      serviceRequirements: (plan.order?.record || plan.orderFields).routeState.serviceRequirements || {},
      syncedAt: plan.syncedAt, fields: plan.fields
    })));
  }

  function nextSharesPlanNo(receiptNos = listBookingPlanReceipts().map((plan) => plan.no)) {
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date()).replaceAll('-', '');
    const prefix = 'LSP' + date;
    const used = receiptNos.filter((no) => no.startsWith(prefix));
    const sequence = Math.max(0, ...used.map((no) => Number(no.slice(prefix.length)))) + 1;
    return prefix + String(sequence).padStart(4, '0');
  }

  function bookingPlanWritebackBlock(row) {
    return row.sourceWritebackBlock || (row.hasPendingVersion ? '外部回写已暂停' : '');
  }

  function sourceBookingWritebackBlock(demand) {
    if (demand.status === 'completed' || demand.source.completed) return '租船订舱单已完结';
    if (demand.source.stopsReceivingPlans) return '股份已停止接收方案';
    if (demand.versions.some((version) => version.type === '版本维护' && version.status === 'pending')) return '外部回写已暂停';
    return '';
  }

  function canEditBookingPlans(row) {
    return row?.status === 'received' && !row.hasPendingVersion;
  }

  function canStartBookingPlan(row) {
    return canEditBookingPlans(row) && !row.stopsReceivingPlans
      && isWaterBreakbulk(row.transportType, row.shippingCategory) && row.lineItems.some((line) => line.remaining > 0);
  }

  function canSendBookingPlan(row) {
    return canEditBookingPlans(row) && !bookingPlanWritebackBlock(row);
  }

  function syncableBookingPlans(row) {
    if (!canEditBookingPlans(row)) return [];
    const canSend = canSendBookingPlan(row);
    return row.plans.filter((plan) => plan.status === '已提交' && (
      plan.sharesNo || (canSend && plan.syncState === '待同步')
    ));
  }

  function canSyncDemandServicePlans(demandNo) {
    return syncableBookingPlans(makeRows().find((row) => row.demandNo === demandNo)).length > 0;
  }

  function syncDemandServicePlans(demandNo, planNo) {
    const row = makeRows().find((item) => item.demandNo === demandNo);
    const plans = syncableBookingPlans(row).filter((plan) => !planNo || plan.no === planNo);
    if (!plans.length) return { error: '当前需求单暂无可同步的已提交方案。' };
    const pending = new Set(plans.filter((plan) => !plan.sharesNo).map((plan) => plan.no));
    if (!pending.size) return { generated: 0, existing: plans.length };
    if (!navigator.onLine) return { error: '网络未连接，恢复后可重试回传。' };
    const receiptNos = listBookingPlanReceipts().map((plan) => plan.no);
    const updated = row.plans.map((plan) => {
      if (!pending.has(plan.no)) return plan;
      const receiptNo = nextSharesPlanNo(receiptNos);
      receiptNos.push(receiptNo);
      return { ...plan, syncState: '待应用', reason: '', sharesNo: receiptNo, syncedAt: new Date().toISOString() };
    });
    if (!updateRecord(demandNo, { plans: updated })) return { error: '服务要求方案保存失败，请重试。' };
    return { generated: pending.size, existing: plans.length - pending.size };
  }

  function savePlan(demandNo, plan) {
    const row = makeRows().find((item) => item.demandNo === demandNo);
    const previous = row?.plans.find((item) => item.no === plan.no);
    if (!canEditBookingPlans(row)) return false;
    const isDraftFlow = !previous || previous.status === '草稿';
    if (isDraftFlow && row.version !== plan.demandVersion) return false;
    if (isDraftFlow && (!previous || plan.status === '已提交') && !canStartBookingPlan(row)) return false;
    if (isDraftFlow && plan.status === '已提交') {
      if (!plan.products.length || plan.products.some((product) =>
        !(product.qty > 0) || product.qty > (row.lineItems.find((line) => line.id === product.lineId)?.remaining ?? 0)
      )) return false;
    }
    if (previous?.status === '已作废') return false;
    if (!isDraftFlow && plan.status !== '已作废') return false;
    return updateRecord(demandNo, { plans: [plan, ...row.plans.filter((item) => item.no !== plan.no)] });
  }

  function decideBookingPlan(demandNo, planNo, decision) {
    const row = makeRows().find((item) => item.demandNo === demandNo);
    const plan = row?.plans.find((item) => item.no === planNo);
    if (!canEditBookingPlans(row) || plan?.status !== '已提交' || !plan.sharesNo || plan.syncState !== '待应用' ||
        !['已应用', '驳回'].includes(decision)) return false;
    const changes = { syncState: decision, reason: decision === '驳回' ? '股份控制塔已驳回方案。' : '' };
    return updateRecord(demandNo, { plans: row.plans.map((item) => item.no === planNo ? { ...item, ...changes } : item) });
  }

  function readRecord(no) {
    try {
      const record = JSON.parse(localStorage.getItem(recordPrefix + no) || 'null');
      const detail = record?.detail;
      if (detail?.status === 'undispatched') return { withdrawn: true };
      if (detail?.source.completed) detail.status = 'completed';
      if (detail) detail.versions = detail.versions.filter((version) => version.status !== 'dispatch-draft');
      return record;
    } catch (_error) {
      return null;
    }
  }

  function updateRecord(no, changes) {
    try {
      const current = readRecord(no);
      if (current?.withdrawn) return false;
      localStorage.setItem(recordPrefix + no, JSON.stringify({ ...current, ...changes }));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function dispatchBooking() {
    const no = newDemandNo();
    if (!no) return '';
    const at = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium' }).format(new Date());
    return updateRecord(no, { dispatch: { at, sourceNo: 'LSR' + no.slice(2) } }) ? no : '';
  }

  function withdrawBooking(no) {
    try {
      localStorage.setItem(recordPrefix + no, JSON.stringify({ withdrawn: true }));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function removeRecord(no) {
    try {
      localStorage.removeItem(recordPrefix + no);
      return true;
    } catch (_error) {
      return false;
    }
  }

  function newDemandNo() {
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date()).replace(/-/g, '');
    const used = new Set(makeRows().map((row) => row.demandNo));
    for (let sequence = 1; sequence < 10000; sequence += 1) {
      const no = 'XQ' + date + String(sequence).padStart(4, '0');
      if (!used.has(no) && !readRecord(no)) return no;
    }
    return '';
  }

  function resolveOrder(no) {
    for (const row of makeRows()) {
      const order = row.orders.find((item) => item.id === no);
      if (order?.record) return order.record;
    }
    return null;
  }

  function saveOrder(demandNo, order) {
    const row = makeRows().find((item) => item.demandNo === demandNo);
    if (row?.status !== 'received') return false;
    const orders = readRecord(demandNo)?.newOrders || [];
    return updateRecord(demandNo, { newOrders: [...orders.filter((item) => item.id !== order.id), order] });
  }

  function listGeneratedOrderNos() {
    return makeRows().flatMap((row) => row.orders.filter((order) => order.record).map((order) => order.id));
  }

  function readReceipt(no) {
    try {
      return JSON.parse(sessionStorage.getItem(receiptKey(no)) || 'null');
    } catch (_error) {
      return null;
    }
  }

  function saveReceipt(no, receipt) {
    try {
      sessionStorage.setItem(receiptKey(no), JSON.stringify(receipt));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function makeRows({ latest = false } = {}) {
    const base = {
      version: 'V1',
      hasPendingVersion: false,
      customer: '昌富利（厦门）有限公司',
      ourCompany: '厦门建发生生物流有限公司',
      contact: '崔孟妍',
      sourceSystem: 'SSP',
      sourceType: '订舱单',
      sourceNo: 'LSR202612010001',
      upstreamDemand: 'GT26Y0222',
      bizType: '出口',
      serviceScope: '运输',
      transportType: '水运',
      shippingCategory: '件杂',
      origin: '厦门',
      destination: 'Klang Westport',
      latestShipmentDate: '2026-12-30',
      lineCount: 1,
      lineItems: [{ id: 'L1', name: '花纹卷板', qty: 80, generatedQty: 0, unit: '吨' }],
      overLines: 0,
      createdDate: '2026-12-01'
    };
    const order = (status, tone, suffix) => {
      const completed = status === '已完成';
      return {
        id: 'FCO20261201' + suffix,
        status,
        statusTone: tone,
        contractNo: 'CRM-20261201' + suffix,
        contractVersion: 'V1.0',
        contractStatus: '已生效',
        productName: '花纹卷板',
        productQty: 80,
        productUnit: '吨',
        logisticsNo: 'LD20261201' + suffix,
        delegationNo: 'FLST20261201' + suffix,
        feedbackStatus: completed ? '已完成' : '已反馈',
        feedbackTone: 'done',
        feedbackDetail: completed ? '到港并完成签收' : '船期已确认，ETD 2026-12-30',
        feedbackUpdatedAt: completed ? '2026-12-01 16:30' : '2026-12-01 15:20',
        supplier: completed ? '中远海特' : '中波轮船有限公司',
        vesselDeclaration: '已宣船',
        vesselDeclarationTone: 'done',
        vesselDetail: completed ? 'YANGTZE FORTUNE / V2620' : 'PACIFIC VENTURE / V2608',
        vesselUpdatedAt: completed ? '2026-11-21 10:00' : '2026-12-01 15:20',
        estimatedRevenue: '¥1,286,400',
        estimatedCost: '¥980,000',
        estimatedGross: '¥306,400',
        actualRevenue: completed ? '¥1,286,400' : '—',
        actualCost: completed ? '¥980,000' : '—',
        actualGross: completed ? '¥306,400' : '—',
        reconciliationStatus: completed ? '已对账' : '对账中',
        invoiceStatus: completed ? '已开票' : '未开票',
        receiptStatus: completed ? '已收款' : '未收款',
        salesperson: '李琛',
        department: '业务一部',
        company: '厦门建发生生物流有限公司'
      };
    };
    const rows = [
      Object.assign({}, base, {
        demandNo: 'XQ202610280031', status: 'received', progress: 'partial', orderCount: 1,
        orders: [order('执行中', 'running', '0009')], lineItems: [{ id: 'L1', name: '花纹卷板', qty: 80, generatedQty: 50, unit: '吨' }], receivedAt: '2026-12-01 10:00', updatedAt: '2026-12-01 10:00',
        hasPendingVersion: true,
        pendingVersion: {
          version: 'V2',
          status: 'pending',
          sourceSystem: 'SSP',
          submittedAt: '2026-12-01 14:30',
          fieldGroups: [
            { title: '单据与来源', fields: [
              ['租船订舱单号', 'XQ202610280031', 'XQ202610280031'],
              ['来源系统', 'SSP', 'SSP'],
              ['来源类型', '订舱单', '订舱单'],
              ['来源单号', 'LSR202612010001', 'LSR202612010001'],
              ['当前状态', '执行中', '执行中'],
              ['方案生成进度', '部分生成', '部分生成'],
              ['需求行数', '1', '1'],
              ['客户需求方案数', '1', '1']
            ]},
            { title: '客户与4PL组织信息', fields: [
              ['客户', '昌富利（厦门）有限公司', '昌富利（厦门）有限公司'],
              ['我方公司', '厦门建发生生物流有限公司', '厦门建发生生物流有限公司'],
              ['客户类型', '内部客户', '内部客户'],
              ['客户所属经营单位', '昌富利（厦门）', '昌富利（厦门）'],
              ['客户联系人', '崔孟妍', '李娟'],
              ['客户联系人电话', '18512345678', '18512345678'],
              ['客户联系人邮箱', 'CMY@chinacnd.com', 'LJ@chinacnd.com'],
              ['客户需求场景', '昌富利租船订舱', '昌富利租船订舱'],
              ['首次创建日期', '2026-12-01', '2026-12-01'],
              ['贸易类型', 'FOB', 'FOB'],
              ['业务员', '李琛', '李琛'],
              ['业务员部门', '业务一部', '业务一部'],
              ['业务员经营单位', '供应链物流科技', '供应链物流科技'],
              ['业务员核算组', '业务一部', '业务一部'],
              ['业务员公司', '厦门建发生生物流有限公司', '厦门建发生生物流有限公司']
            ]},
            { title: '服务与运输要求', fields: [
              ['服务范围', '运输', '运输'],
              ['运输类型', '水运', '水运'],
              ['装运类别', '件杂', '件杂'],
              ['起运港', '厦门', '厦门'],
              ['起运港国别/省市区', '亚洲/中国', '亚洲/中国'],
              ['起运港联系人', '崔孟妍', '崔孟妍'],
              ['起运港联系方式', '18512345678', '18512345678'],
              ['起运港码头', '--', '--'],
              ['目的港', 'Klang Westport', 'Port Klang'],
              ['目的港国别/省市区', '亚洲/马来西亚', '亚洲/马来西亚'],
              ['目的港联系人', '崔孟妍', '崔孟妍'],
              ['目的港联系方式', '18512345678', '18512345678'],
              ['卸货港码头', '--', '--'],
              ['最迟装运日期', '2026-12-30', '2026-12-30'],
              ['卸货条款', 'LO', 'LINER TERMS'],
              ['是否直航', '否', '否'],
              ['船证要求', '1', '1'],
              ['船龄要求', '--', '--'],
              ['佣金比例', '10%', '12%'],
              ['邮件接收人 + 邮箱', '崔孟妍（CMY@chinacnd.com）、李娟（LJ@chinacnd.com）', '李娟（LJ@chinacnd.com）']
            ]},
            { title: '保险与合同约定', fields: [
              ['是否免保险', '是', '是'],
              ['签约方式', 'E建签签约', 'E建签签约'],
              ['合同正文类型', '系统自动生成', '系统自动生成']
            ]},
            { title: '订舱备注字段', fields: [
              ['销售合同号', 'FGQXE260721CD-2', 'FGQXE260721CD-2'],
              ['采购合同号', 'HC26CD018', 'HC26CD018'],
              ['合同抬头', '建发钢铁国际贸易有限公司', '建发钢铁国际贸易有限公司'],
              ['合同客户', 'ZEENNI STEEL', 'ZEENNI STEEL'],
              ['贸易供应商', 'HUI CHUANG HK GR', 'HUI CHUANG HK GR'],
              ['销售价格条款', 'CIF', 'CIF'],
              ['采购价格条款', 'FOB', 'FOB'],
              ['对外交货期', '2026-11-18', '2026-11-18'],
              ['运费测算单价', '¥650/吨', '¥650/吨'],
              ['港杂预估单价', '¥120/吨', '¥120/吨']
            ]},

          ],
          products: [
            { version: 'V1 · 执行中', changeType: '变更前', name: '花纹卷板', description: '花纹卷板--', qty: '80', unit: '吨', pieceWeight: '10吨', spec: '1', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '545', amount: '43,600.00', currency: '人民币', packageQty: '80', packageUnit: '吨', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同', nameEn: 'Checkered Steel Coil' },
            { version: 'V2 · 待接收', changeType: '变更', name: '花纹卷板', description: '花纹卷板--', qty: '100', unit: '吨', pieceWeight: '10吨', spec: '1', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '545', amount: '54,500.00', currency: '人民币', packageQty: '100', packageUnit: '吨', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同', nameEn: 'Checkered Steel Coil' },
            { version: 'V1 · 执行中', changeType: '删除', name: '彩涂卷板', description: '彩涂卷板--', qty: '30', unit: '吨', pieceWeight: '8吨', spec: '1.2', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '600', amount: '18,000.00', currency: '人民币', packageQty: '30', packageUnit: '吨', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同', nameEn: 'Color-coated Steel Coil' },
            { version: 'V2 · 待接收', changeType: '新增', name: '镀锌卷板', description: '镀锌卷板--', qty: '20', unit: '吨', pieceWeight: '9吨', spec: '1.5', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '580', amount: '11,600.00', currency: '人民币', packageQty: '20', packageUnit: '吨', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同', nameEn: 'Galvanized Steel Coil' }
          ]
        }
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280032', sourceNo: 'LSR202612010002', status: 'pending', progress: 'none', orderCount: 0,
        orders: [], receivedAt: '2026-12-01 09:20', updatedAt: '2026-12-01 09:20'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280033', sourceNo: 'LSR202612010003', status: 'rejected', progress: 'none', orderCount: 0,
        orders: [], receivedAt: '2026-12-01 09:30', updatedAt: '2026-12-01 09:30'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280034', sourceNo: 'LSR202612010004', status: 'completed', progress: 'complete', orderCount: 1,
        orders: [order('已完成', 'done', '0012')], lineItems: [{ id: 'L1', name: '花纹卷板', qty: 80, generatedQty: 80, unit: '吨' }], receivedAt: '2026-12-01 10:00', updatedAt: '2026-12-01 10:00'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280035', sourceNo: 'LSR202612010005', version: 'V2', status: 'received', progress: 'complete', orderCount: 1,
        orders: [order('执行中', 'running', '0010')],
        origin: '上海', destination: 'Port Klang', latestShipmentDate: '2027-01-05',
        lineItems: [
          { id: 'L1', name: '镀锌卷板', qty: 45, generatedQty: 45, unit: '吨' },
          { id: 'L2', name: '彩涂卷板', qty: 20, generatedQty: 20, unit: '吨' }
        ],
        lineCount: 2, receivedAt: '2026-12-01 11:20', updatedAt: '2026-12-01 15:40'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280036', sourceNo: 'LSR202612010006', status: 'pending', progress: 'none', orderCount: 0,
        orders: [], origin: '厦门', destination: 'Singapore', latestShipmentDate: '2027-01-10',
        lineItems: [
          { id: 'L1', name: '热轧卷板', qty: 120, generatedQty: 0, unit: '吨' },
          { id: 'L2', name: '冷轧卷板', qty: 60, generatedQty: 0, unit: '吨' },
          { id: 'L3', name: '镀锌卷板', qty: 30, generatedQty: 0, unit: '吨' }
        ],
        lineCount: 3, receivedAt: '2026-12-01 09:40', updatedAt: '2026-12-01 09:40'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280037', sourceNo: 'LSR202612010007', status: 'rejected', progress: 'none', orderCount: 0,
        orders: [], origin: '宁波', destination: 'Lagos', latestShipmentDate: '2027-01-12',
        lineItems: [{ id: 'L1', name: '中厚板', qty: 60, generatedQty: 0, unit: '吨' }],
        receivedAt: '2026-12-01 14:10', updatedAt: '2026-12-01 14:10'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280038', sourceNo: 'LSR202612010008', version: 'V3', status: 'completed', progress: 'complete', orderCount: 1,
        orders: [order('已完成', 'done', '0013')], origin: '青岛', destination: 'Rotterdam', latestShipmentDate: '2027-01-18',
        lineItems: [
          { id: 'L1', name: '花纹卷板', qty: 100, generatedQty: 100, unit: '吨' },
          { id: 'L2', name: '镀锌卷板', qty: 40, generatedQty: 40, unit: '吨' }
        ],
        lineCount: 2, receivedAt: '2026-12-01 10:30', updatedAt: '2026-12-01 16:20'
      })
    ];
    const existingNos = new Set(rows.map((row) => row.demandNo));
    try {
      Object.keys(localStorage).filter((key) => key.startsWith(recordPrefix)).forEach((key) => {
        const no = key.slice(recordPrefix.length);
        const record = readRecord(no);
        if (existingNos.has(no)) return;
        if (record?.dispatch) {
          const { at, sourceNo } = record.dispatch;
          rows.unshift({ ...base, demandNo: no, orders: [], status: 'pending', sourceNo, dispatchedAt: at,
            createdDate: at.slice(0, 10), updatedAt: at, receivedAt: '--' });
        } else if (record?.detail) {
          rows.unshift({ ...base, demandNo: no, orders: [], lineItems: [] });
        }
      });
    } catch (_error) {}

    return rows.flatMap((sample) => {
      const record = readRecord(sample.demandNo);
      if (record?.withdrawn) return [];
      const receipt = sample.status === 'pending' ? readReceipt(sample.demandNo) : null;
      const row = { ...sample };
      if (row.hasPendingVersion) {
        row.status = 'pending';
        row.updatedAt = row.pendingVersion.submittedAt;
      }
      if (receipt) Object.assign(row, receipt, { status: 'received', updatedAt: receipt.receivedAt });
      if (record?.detail) {
        const detail = record.detail;
        Object.assign(row, {
          customer: detail.customer, contact: detail.contactName, ourCompany: detail.ourCompany,
          sourceSystem: detail.source.system, sourceType: detail.source.type, sourceNo: detail.source.no,
          bizType: detail.bizType || row.bizType,
          serviceScope: selectionValues(detail.serviceScopes).join('、'),
          transportType: selectionValues(detail.serviceItems).join('、'),
          shippingCategory: selectionValues(detail.shippingCategories).join('、'),
          origin: detail.transportRequirement?.originPort, destination: detail.transportRequirement?.destinationPort,
          latestShipmentDate: detail.transportRequirement?.latestShipmentDate,
          createdDate: detail.system.createdAt.slice(0, 10), updatedAt: detail.system.updatedAt,
          status: detail.status, version: detail.currentVersion, latestVersion: detail.versions.at(-1)?.version,
          stopsReceivingPlans: Boolean(detail.source.stopsReceivingPlans),
          sourceWritebackBlock: sourceBookingWritebackBlock(detail),
          hasPendingVersion: detail.versions.some((version) => version.status === 'pending' && version.type === '版本维护'),
          pendingVersion: null,
          receivedAt: detail.status === 'rejected' ? detail.source.rejectedAt : detail.source.receivedAt,
          lineItems: detail.lines.map((line) => ({ id: line.id, name: line.name, qty: line.required, unit: line.unit }))
        });
      }
      if (record?.rejection) {
        Object.assign(row, { status: 'rejected', receivedAt: record.rejection.at, updatedAt: record.rejection.at });
      }
      if (latest) {
        const version = record?.detail?.versions.at(-1);
        const source = version?.snapshot;
        if (source) {
          const fields = source.fields || {};
          const transport = fields.transportRequirement || {};
          const lines = fields.lines?.map((line) => ({ id: line.id, name: line.name, qty: line.required, unit: line.unit })) || row.lineItems;
          Object.assign(row, {
            status: row.status === 'completed' ? 'completed' : version.status,
            customer: fields.customer ?? row.customer, ourCompany: fields.ourCompany ?? row.ourCompany,
            contact: fields.contactName ?? row.contact, bizType: fields.bizType ?? row.bizType,
            serviceScope: selectionValues(fields.serviceScopes ?? row.serviceScope).join('、'),
            transportType: selectionValues(fields.serviceItems ?? row.transportType).join('、'),
            shippingCategory: selectionValues(fields.shippingCategories ?? row.shippingCategory).join('、'),
            origin: transport.originPort ?? row.origin, destination: transport.destinationPort ?? row.destination,
            latestShipmentDate: transport.latestShipmentDate ?? row.latestShipmentDate,
            lineItems: lines.map((line) => ({ ...line, qty: source.quantities?.[line.id] ?? line.qty }))
          });
        } else if (row.pendingVersion) {
          const pending = row.pendingVersion;
          const fields = new Map(pending.fieldGroups.flatMap((group) => group.fields.map(([label, , value]) => [label, value])));
          const lines = pending.products.filter((product) => product.version.startsWith(pending.version));
          Object.assign(row, {
            customer: fields.get('客户'), ourCompany: fields.get('我方公司'), contact: fields.get('客户联系人'),
            serviceScope: fields.get('服务范围'), transportType: fields.get('运输类型'), shippingCategory: fields.get('装运类别'),
            origin: fields.get('起运港'), destination: fields.get('目的港'), latestShipmentDate: fields.get('最迟装运日期'),
            lineItems: lines.map((line, index) => ({
              id: sample.lineItems.find((item) => item.name === line.name)?.id || 'L' + (index + 1),
              name: line.name, qty: Number(line.qty), unit: line.unit
            }))
          });
        }
      }
      row.sourceNo = bookingSourceNo(row.sourceSystem, row.sourceNo);
      if (row.sourceSystem === 'SSP') row.sourceType = '订舱单';
      const source = {
        no: bookingSourceNo(sample.sourceSystem, sample.sourceNo), customer: sample.customer, company: sample.ourCompany,
        supplier: '厦门建发生生物流有限公司', merchant: '厦门建发生生物流主体商户',
        origin: sample.origin, destination: sample.destination, latestShipmentDate: sample.latestShipmentDate,
        contract: { signMethod: 'E建签签约', bodyType: '系统自动生成' },
        businessDate: sample.createdDate, tradeTerms: 'FOB',
        org: { salesperson: '李琛', department: '钢材一部', businessUnit: '昌富利（厦门）', accountingGroup: '钢材一部', salesmanCompany: sample.ourCompany }
      };
      const samplePlans = sample.orders.map((order) => {
        const failed = sample.demandNo === 'XQ202610280035';
        const completed = sample.status === 'completed';
        const plan = {
          no: 'XQFA' + order.id.slice(3), version: 'V1', demandVersion: sample.version, source,
          status: '已提交', syncState: failed ? '驳回' : completed ? '已应用' : '待应用',
          reason: failed ? '股份退回：请补充商品防潮说明。' : '',
          sharesNo: 'LSP' + order.id.slice(3),
          submittedAt: '2026-12-01 10:30:00', syncedAt: '2026-12-01T02:30:00.000Z',
          fields: { ...planDefaults(source), laycanStart: '2026-12-26', laycanEnd: '2026-12-30', price: 650, note: '按批次安排装运及签约。' },
          products: sample.lineItems.filter((line) => line.generatedQty > 0).map((line) => ({
            lineId: line.id, name: line.name, qty: line.generatedQty, unit: line.unit, required: line.qty,
            tradeContractNo: 'FGQXE230927QDC-AC-CFL'
          }))
        };
        plan.order = createPlanOrder(sample, plan, completed ? '已完结' : '待审核', 'FCO20261201' + String(Number(order.id.slice(-4)) + 100).padStart(4, '0'));
        return plan;
      });
      row.plans = record?.plans?.map((plan) => {
        const legacy = { 待股份确认: '待应用', 已确认: '已应用', 同步失败: plan.failureType === 'returned' ? '驳回' : '待同步' };
        return { ...plan, syncState: legacy[plan.syncState] || plan.syncState };
      }) || samplePlans;
      row.orders = [...row.plans.flatMap((plan) => plan.order ? [plan.order] : []), ...(record?.newOrders || [])];
      row.orderCount = row.orders.length;
      row.lineItems = planMetrics(row.lineItems, row.plans);
      row.progress = planProgress(row.lineItems);
      return row;
    });
  }

  window.DemandData = {
    makeRows, companyOptions, readReceipt, saveReceipt, readRecord, updateRecord, removeRecord, newDemandNo,
    resolveOrder, saveOrder, listGeneratedOrderNos, bookingSourceNo, bookingVersionLabel, dispatchBooking, withdrawBooking,
    planDefaults, planMetrics, planProgress,
    createPlanOrder, planFees, savePlan, decideBookingPlan,
    listBookingPlanReceipts, selectionValues, isWaterBreakbulk,
    sourceBookingWritebackBlock, canEditBookingPlans, canStartBookingPlan,
    canSendBookingPlan, canSyncDemandServicePlans, syncDemandServicePlans
  };
})();
