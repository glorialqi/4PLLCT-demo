/* Shared prototype fixtures and lightweight cross-page state helpers.
   The pages remain static; this file only keeps demo records consistent. */
(function () {
  'use strict';

  const STORAGE = {
    selectedOrder: 'ct:selectedCustomerOrder',
    listState: 'ct:customerOrderListState',
    draftPrefix: 'ct:customerOrderDraft:'
  };

  const customerOrders = {
    'FCO202610270004': {
      no: 'FCO202610270004', status: '待履约', orderConfirmationStatus: '未确认', orderGoodsQuantity: 1.2, generatedLogisticsDemandQuantity: 0, customer: '山东港口国际贸易集团有限公司',
      goods: '进口纸浆', total: '1.20 万吨', origin: '青岛港', destination: '日照港',
      businessType: '进口', serviceScope: ['运输', '报关清关'], transportType: '水运', loadType: '散货',
      sales: '梁露', company: '厦门建发物流有限公司', department: '物流运营部',
      consignments: ['2103654897215401984'], businessDate: '2026-10-23',
      projectNo: 'PRJ-2026-1023-04', tradeTerm: 'CIF', contact: '梁露', phone: '0592-259-2236',
      email: 'lianglu@endlogistics.com', remark: '合同待发起签署，签署完成后再安排物流。',
      profit: {
        estimatedRevenue: '¥4,150,000', estimatedCost: '¥3,150,000',
        estimatedGross: '¥1,000,000', margin: '24.10%'
      },
      contract: {
        no: '—', version: '—', status: '未生成', signMethod: '线下签约',
        signMode: '物流平台公司签约', platformCompany: '厦门建发供应链物流科技有限公司',
        principalName: '梁露', principalPhone: '0592-259-2236',
        principalAddress: '中国厦门市环岛东路1699号建发国际大厦27楼', principalEmail: 'lianglu@endlogistics.com',
        counterpartyName: '王保君', counterpartyPhone: '15064886112',
        counterpartyAddress: '亚洲/中国/山东省/青岛市/黄岛区 山东省青岛市黄岛区', counterpartyEmail: 'Richlay@zg-express.com'
      }
    },
    'FCO202610270003': {
      no: 'FCO202610270003', status: '待履约', orderConfirmationStatus: '已确认', orderGoodsQuantity: 2.5, generatedLogisticsDemandQuantity: 2.5, customer: '青岛港国际股份有限公司',
      goods: '铁矿石', total: '2.50 万吨', origin: '青岛港', destination: '日照港',
      businessType: '内贸', serviceScope: ['运输'], transportType: '水运', loadType: '散货',
      sales: '鲤鱼旗', company: '厦门建发物流有限公司', department: '物流运营部',
      consignments: ['2103652106571845520'], businessDate: '2026-10-22',
      projectNo: 'PRJ-2026-1022-03', tradeTerm: 'FOB', contact: '王保君', phone: '15064886112',
      email: 'Richlay@zg-express.com', remark: '合同签署中，预计 2 个工作日内完成正本回收。',
      profit: {
        estimatedRevenue: '¥6,800,000', estimatedCost: '¥5,360,000',
        estimatedGross: '¥1,440,000', margin: '21.18%'
      },
      contract: {
        no: 'CON2026103000248', version: 'V1.1', status: '签约中', signMethod: 'E建签签约',
        signMode: '物流平台公司签约', platformCompany: '厦门建发供应链物流科技有限公司',
        principalName: '鲤鱼旗', principalPhone: '0592-259-2236',
        principalAddress: '中国厦门市环岛东路1699号建发国际大厦27楼', principalEmail: 'sulirong@endlogistics.com',
        counterpartyName: '王保君', counterpartyPhone: '15064886112',
        counterpartyAddress: '亚洲/中国/山东省/青岛市/黄岛区 山东省青岛市黄岛区', counterpartyEmail: 'Richlay@zg-express.com'
      }
    },
    'FCO202610270010': {
      no: 'FCO202610270010', status: '履约中', orderGoodsQuantity: 10, generatedLogisticsDemandQuantity: 10, customer: '青岛绿洲园花生食品有限公司',
      goods: '玉米', total: '10 吨', origin: '厦门港', destination: '上官栗子四果汤(文化宫店)',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '散货',
      sales: '鲤鱼旗', company: '厦门建发物流有限公司', department: '物流运营部',
      consignments: ['2102957467694845952'], businessDate: '2026-10-27',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
    },
    'FCO202610270009': {
      no: 'FCO202610270009', status: '履约中', orderGoodsQuantity: 10, generatedLogisticsDemandQuantity: 5, customer: '青岛绿洲园花生食品有限公司',
      goods: '玉米', total: '10 吨', origin: '厦门港', destination: '上官栗子四果汤(文化宫店)',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '散货',
      sales: '鲤鱼旗', company: '厦门建发物流有限公司', department: '物流运营部',
      consignments: ['2102960421436968960'], businessDate: '2026-10-27',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
    },
    'FCO202610270008': {
      no: 'FCO202610270008', status: '待履约', orderConfirmationStatus: '已确认', orderGoodsQuantity: 300, generatedLogisticsDemandQuantity: 0, customer: '中国重汽集团',
      goods: '重卡卡车', total: '300 台', origin: '青岛港', destination: '上海港',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '件杂货',
      sales: '庄巧玲', company: '厦门建发物流有限公司', department: '件杂部',
      consignments: ['2102960975970095104', '2102960975970095105'], businessDate: '2026-10-26',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
    },
    'FCO202611250001': {
      no: 'FCO202611250001', status: '待履约', orderConfirmationStatus: '已确认', orderGoodsQuantity: 1.2, generatedLogisticsDemandQuantity: 0, customer: '青岛绿洲园花生食品有限公司',
      goods: '进口纸浆', total: '1.20 万吨', origin: '--', destination: '--',
      businessType: '进口', serviceScope: ['报关清关'], transportType: '', loadType: '',
      sales: '鲤鱼旗', company: '厦门建发物流有限公司', department: '物流运营部',
      consignments: ['210611250001'], businessDate: '2026-11-25',
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: ''
    },
    'FCO202611250002': {
      no: 'FCO202611250002', status: '待履约', orderConfirmationStatus: '已确认', orderGoodsQuantity: 300, generatedLogisticsDemandQuantity: 0, customer: '中国重汽集团',
      goods: '重卡卡车', total: '300 台', origin: '--', destination: '--',
      businessType: '出口', serviceScope: ['仓储'], transportType: '', loadType: '',
      sales: '庄巧玲', company: '厦门建发亚投新能源物流有限公司', department: '件杂部',
      consignments: ['210611250002'], businessDate: '2026-11-25',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
    },
    'FCO202610270007': {
      no: 'FCO202610270007', status: '创建', customer: '中国宝武钢铁集团有限公司',
      goods: 'PB粉矿', total: '8.50 万吨', origin: 'Port Hedland', destination: '舟山鼠浪湖',
      businessType: '进口', serviceScope: ['报关清关'], transportType: '水运', loadType: '散货',
      sales: '刘婷', company: '厦门建发物流有限公司', department: '单证客服部',
      consignments: ['2104489744589164545'], businessDate: '2026-10-26',
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: '', contract: { status: '' }
    },
    'FCO202610270006': {
      no: 'FCO202610270006', status: '待审核', customer: '浙江吉利控股集团',
      goods: '新能源整车', total: '450 台', origin: '宁波梅山港', destination: '比利时安特卫普',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '集装箱',
      sales: '鲤鱼旗', company: '厦门建发物流有限公司', department: '物流运营部',
      consignments: ['CT-2026-1027-01'], businessDate: '2026-10-25',
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: ''
    },
    'FCO202610270005': {
      no: 'FCO202610270005', status: '驳回', customer: '厦门象屿股份有限公司',
      goods: '钢材', total: '1.20 万吨', origin: '厦门港', destination: '胡志明港',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '散货',
      sales: '庄巧玲', company: '厦门建发物流有限公司', department: '件杂部',
      consignments: [], businessDate: '2026-10-24',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: '', contract: { status: '' }
    },
    'CO-20260901-BULK': {
      no: 'CO-20260901-BULK', status: '履约中', customer: '中国宝武钢铁集团有限公司',
      goods: 'PB粉矿', total: '8.50 万吨', origin: 'Port Hedland', destination: '武汉青山码头',
      businessType: '进口', serviceScope: ['运输', '报关清关', '仓储'], transportType: '水运', loadType: '散货',
      sales: '庄巧玲', company: '厦门建发亚投新能源物流有限公司', department: '件杂部',
      consignments: [], businessDate: '2026-09-01',
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: 'Port Hedland → 舟山鼠浪湖 → 武汉青山码头'
    },
    'CO-20260903-DOMESTIC': {
      no: 'CO-20260903-DOMESTIC', status: '已完结', customer: '中国石油天然气股份有限公司',
      goods: '环氧丙烷', total: '2.80 万吨', origin: '南京化学工业园', destination: '武汉青山石化码头',
      businessType: '内贸', serviceScope: ['运输'], transportType: '水运', loadType: '散货',
      sales: '王静铭', company: '厦门建发亚投新能源物流有限公司', department: '调度组',
      consignments: [], businessDate: '2026-09-03',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
    },
    'CO-20260904-BREAKBULK': {
      no: 'CO-20260904-BREAKBULK', status: '履约中', customer: '中国重汽集团',
      goods: '重卡卡车', total: '300 台', origin: '青岛港件杂货码头', destination: '东非蒙巴萨港',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '件杂货',
      sales: '庄巧玲', company: '厦门建发亚投新能源物流有限公司', department: '件杂部',
      orderConfirmationStatus: '已确认', orderGoodsQuantity: 300, generatedLogisticsDemandQuantity: 120,
      consignments: [], businessDate: '2026-09-10',
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
    },
    'CO-20260905-PENDING': {
      no: 'CO-20260905-PENDING', status: '待履约', customer: '浙江吉利控股集团有限公司',
      goods: '新能源纯电乘用车', total: '450 台', origin: '宁波梅山港', destination: '比利时安特卫普',
      businessType: '出口', serviceScope: ['运输'], transportType: '水运', loadType: '集装箱',
      sales: '', company: '厦门建发亚投新能源物流有限公司', department: '',
      consignments: [], businessDate: '2026-09-05',
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: ''
    },
    'CO-20260902-CONTAINER': {
      no: 'CO-20260902-CONTAINER', status: '履约中', customer: '三一重工股份有限公司',
      goods: '履带式挖掘机', total: '500 TEU', origin: '长沙/株洲', destination: '汉堡港/鹿特丹',
      businessType: '出口', serviceScope: ['运输', '报关清关'], transportType: '水运', loadType: '集装箱',
      sales: '', company: '厦门建发亚投新能源物流有限公司', department: '',
      consignments: [], businessDate: '2026-09-02',
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: ''
    }
  };

  /* 客户订单列表演示数据与客户需求单主数据保持一致。 */
  const demandAlignedOrderSpecs = [
    ['FCO202612010001', '创建', '未确认', '未生成', 0],
    ['FCO202612010002', '创建', '未确认', '未生成', 0],
    ['FCO202612010003', '待审核', '未确认', '未生成', 0],
    ['FCO202612010004', '待审核', '未确认', '未生成', 0],
    ['FCO202612010005', '驳回', '未确认', '未生成', 0],
    ['FCO202612010006', '驳回', '未确认', '未生成', 0],
    ['FCO202612010007', '待履约', '已确认', '已生效', 0],
    ['FCO202612010008', '待履约', '已确认', '已生效', 0],
    ['FCO202612010009', '履约中', '已确认', '已生效', 40],
    ['FCO202612010010', '履约中', '已确认', '已生效', 40],
    ['FCO202612010012', '已完结', '已确认', '已生效', 80],
    ['FCO202612010013', '已完结', '已确认', '已生效', 80],
    ['FCO202612010014', '已取消', '已确认', '已生效', 0],
    ['FCO202612010015', '已取消', '已确认', '已生效', 0],
    ['FCO202612010016', '待履约', '未确认', '未生成', 0],
    ['FCO202612010017', '履约中', '未确认', '未生成', 0],
    ['FCO202612010018', '履约中', '未确认', '未生成', 40]
  ];
  const demandAlignedRouteState = {
    viewMode: 'card',
    activeTab: 0,
    routes: [{
      id: 'R-demand-1',
      collapsed: false,
      type: '水运',
      shipmentCategory: '件杂',
      shippingType: '国际航运',
      originPort: '厦门',
      originRegion: '亚洲/中国',
      originTerminal: '',
      destinationPort: 'Klang Westport',
      destinationRegion: '亚洲/马来西亚',
      destinationTerminal: '',
      latestShipmentDate: '',
      dischargeTerms: 'LO',
      directSailing: '否',
      vesselCertificate: '1',
      vesselAge: '',
      commissionRate: 10,
      operationRequirements: [],
      mailRecipients: [
        { name: '崔孟妍', email: 'CMY@chinacnd.com' },
        { name: '李娟', email: 'LJ@chinacnd.com' }
      ],
      parties: {},
      containers: [],
      items: [{
        id: 'P1',
        sourceProductId: 'P1',
        name: '花纹卷板',
        description: '花纹卷板--',
        pieceCount: 8,
        pieceCountUnit: '件',
        grossWeight: 80,
        grossWeightUnit: '吨',
        volume: 0,
        volumeUnit: 'm³',
        standardQty: 80,
        standardUnit: '吨',
        pieceWeight: '10吨',
        specDimensions: '1',
        heightDescription: '--',
        overRate: 10,
        underRate: 10,
        goodsValueUnitPrice: 545,
        goodsValueAmount: 43600,
        goodsValueCurrency: 'CNY',
        englishName: 'Checkered Steel Coil',
        tradeContractNo: 'FGQXE230927QDC-AC-CFL',
        tradeContractType: '销售合同'
      }]
    }],
    estimatedReceivables: [],
    estimatedPayables: []
  };
  const newVersionOrderNos = ['FCO202612010009', 'FCO202612010016', 'FCO202612010017'];
  demandAlignedOrderSpecs.forEach(([no, status, confirmationStatus, contractStatus, generatedQty]) => {
    const contractGenerated = !['未生成', '未创建'].includes(contractStatus);
    customerOrders[no] = {
      no,
      orderVersion: newVersionOrderNos.includes(no) ? '2.0' : '1.0',
      hasNewVersion: newVersionOrderNos.includes(no),
      newVersion: newVersionOrderNos.includes(no) ? '2.0' : '',
      status,
      orderConfirmationStatus: confirmationStatus,
      orderGoodsQuantity: 80,
      generatedLogisticsDemandQuantity: generatedQty,
      customer: '昌富利（厦门）有限公司',
      customerType: '内部客户',
      principalOrg: '昌富利（厦门）',
      settlementHeader: '昌富利（厦门）有限公司',
      goods: '花纹卷板',
      total: '80 吨',
      origin: '厦门',
      destination: 'Klang Westport',
      businessType: '出口',
      serviceScope: ['运输'],
      transportType: '水运',
      loadType: '件杂',
      sales: '李琛',
      company: '厦门建发生生物流有限公司',
      department: '钢材一部',
      accountingGroup: '钢材一部',
      businessUnit: '昌富利（厦门）',
      consignments: ['XQ202610280031'],
      businessDate: '2026-12-01',
      projectNo: 'GT26Y0222',
      tradeTerm: 'FOB',
      contact: '崔孟妍',
      phone: '18512345678',
      email: 'CMY@chinacnd.com',
      remark: '由客户需求单 XQ202610280031 发起，商品为花纹卷板。',
      sourceType: '客户需求单',
      sourceNo: 'XQ202610280031',
      routeState: JSON.parse(JSON.stringify(demandAlignedRouteState)),
      actualReceivables: ['履约中', '已完结'].includes(status) ? [
        { feeItem: '海运费', settlementParty: '昌富利（厦门）有限公司', taxRate: 0, ppcc: 'PP', unitPrice: 100, currency: 'CNY', quantity: 50, unit: '吨', containerType: '--', originalAmount: 5000, exchangeRate: 1, localAmount: 5000, remark: '按实际物流需求结算', logisticsDemandNo: 'LD202612010001', reconciliationNo: 'DZ202612010001', commissionRate: 10, commissionAmount: 500, invoiceStatus: status === '已完结' ? '已开票' : '待开票', paymentStatus: status === '已完结' ? '已收款' : '待收款' },
        { feeItem: '港杂费', settlementParty: '昌富利（厦门）有限公司', taxRate: 6, ppcc: 'PP', unitPrice: 50, currency: 'CNY', quantity: 100, unit: '吨', containerType: '--', originalAmount: 5000, exchangeRate: 1, localAmount: 5000, remark: '港口操作及杂费', logisticsDemandNo: 'LD202612010001', reconciliationNo: 'DZ202612010002', commissionRate: 10, commissionAmount: 500, invoiceStatus: status === '已完结' ? '已开票' : '待开票', paymentStatus: status === '已完结' ? '已收款' : '待收款' }
      ] : [],
      actualPayables: ['履约中', '已完结'].includes(status) ? [
        { feeItem: '海运费', settlementParty: '中波轮船有限公司', taxRate: 0, ppcc: 'CC', unitPrice: 80, currency: 'CNY', quantity: 50, unit: '吨', containerType: '--', originalAmount: 4000, exchangeRate: 1, localAmount: 4000, remark: '供应商执行费用', logisticsDemandNo: 'LD202612010001', reconciliationNo: 'DZ202612010003', commissionRate: 0, commissionAmount: 0, invoiceStatus: status === '已完结' ? '已收票' : '待收票', paymentStatus: status === '已完结' ? '已付款' : '待付款' },
        { feeItem: '港杂费', settlementParty: '厦门港务物流有限公司', taxRate: 6, ppcc: 'CC', unitPrice: 60, currency: 'CNY', quantity: 100, unit: '吨', containerType: '--', originalAmount: 6000, exchangeRate: 1, localAmount: 6000, remark: '港口操作及杂费', logisticsDemandNo: 'LD202612010001', reconciliationNo: 'DZ202612010004', commissionRate: 0, commissionAmount: 0, invoiceStatus: status === '已完结' ? '已收票' : '待收票', paymentStatus: status === '已完结' ? '已付款' : '待付款' }
      ] : [],
      profit: {
        estimatedRevenue: '¥10,000.00',
        estimatedCost: '¥10,000.00',
        estimatedGross: '¥0.00',
        margin: '0.00%'
      },
      contract: {
        no: contractGenerated ? 'CRM-' + no.replace(/^FCO/, '') : '—',
        version: contractGenerated ? 'V1.0' : '—',
        status: contractStatus,
        createContract: 'y',
        templateSource: '客户',
        bodyType: 'manual_upload',
        signMethod: '线下签约',
        signMode: '物流平台公司签约',
        platformCompany: '厦门建发生生物流有限公司',
        principalName: '崔孟妍',
        principalPhone: '18512345678',
        principalAddress: '中国厦门市思明区',
        principalEmail: 'CMY@chinacnd.com',
        counterpartyName: '崔孟妍',
        counterpartyPhone: '18512345678',
        counterpartyAddress: '亚洲/马来西亚',
        counterpartyEmail: 'CMY@chinacnd.com'
      }
    };
  });

  function readJson(storage, key) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_error) {
      return null;
    }
  }

  function writeJson(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function rememberSelectedOrder(record) {
    if (!record || !record.no) return false;
    const baseRecord = customerOrders[record.no] || {};
    return writeJson(sessionStorage, STORAGE.selectedOrder, { ...baseRecord, ...record, savedAt: Date.now() });
  }

  function readSelectedOrder(no) {
    const record = readJson(sessionStorage, STORAGE.selectedOrder);
    if (!record || (no && record.no !== no)) return null;
    return record;
  }

  function resolveCustomerOrder(no) {
    if (!no) return null;
    return readSelectedOrder(no) || customerOrders[no] || null;
  }

  function readListState() {
    const state = readJson(sessionStorage, STORAGE.listState);
    if (!state || !state.savedAt || Date.now() - state.savedAt > 30 * 60 * 1000) return null;
    return state;
  }

  function saveListState(state) {
    return writeJson(sessionStorage, STORAGE.listState, { ...state, savedAt: Date.now() });
  }

  function draftKey(no) {
    return STORAGE.draftPrefix + no;
  }

  function readDraft(no) {
    return no ? readJson(sessionStorage, draftKey(no)) : null;
  }

  function saveDraft(no, value) {
    if (!no) return false;
    return writeJson(sessionStorage, draftKey(no), { ...value, savedAt: Date.now() });
  }

  function clearDraft(no) {
    if (!no) return;
    try { sessionStorage.removeItem(draftKey(no)); } catch (_error) {}
  }

  const logisticsDraftsKey = 'ct:logisticsDemandsFromOrders';
  const logisticsSourceFields = {
    no: '客户订单编号',
    customer: '客户',
    customerType: '客户类型',
    settlementHeader: '客户结算抬头',
    principalOrg: '内部客户所属经营单位',
    contact: '客户联系人',
    phone: '客户联系人电话',
    email: '客户联系人邮箱',
    sales: '业务员',
    department: '部门',
    accountingGroup: '核算组',
    company: '公司',
    businessUnit: '经营单位',
    businessType: '业务类型',
    businessDate: '业务日期',
    projectNo: '关联物流项目',
    tradeTerm: '贸易条款',
    remark: '订单备注',
    sourceType: '订单创建方式'
  };

  function orderForLogisticsDemand(order, fields = {}, routeState = order.routeState) {
    const source = { ...order, routeState };
    Object.entries(logisticsSourceFields).forEach(([key, label]) => {
      if (Object.hasOwn(fields, label)) source[key] = fields[label];
    });
    if (Object.hasOwn(fields, '客户单号')) source.consignments = [fields['客户单号']].filter(Boolean);
    return source;
  }

  function listLogisticsDrafts() {
    return readJson(localStorage, logisticsDraftsKey) || [];
  }

  function openLogisticsDraft(order, { arrangement = false } = {}) {
    if (!order?.no) return false;
    const drafts = listLogisticsDrafts();
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const prefix = 'FLR' + date.replace(/-/g, '');
    const sequence = drafts.filter((draft) => draft.no.startsWith(prefix)).length + 1;
    const no = prefix + String(sequence).padStart(4, '0');
    if (!writeJson(localStorage, logisticsDraftsKey, [{ no, order, arrangement }, ...drafts])) return false;

    const url = new URL('logistics-demand-detail-prototype.html', window.location.href);
    url.search = new URLSearchParams({ no, mode: 'create', from: 'customer-order' });
    if (arrangement) url.searchParams.set('section', 'arrangement');
    if (window.self !== window.top) {
      url.searchParams.set('embed', '1');
      window.parent.postMessage({ type: 'ct-sync-navigation', page: 'logistics-demand-list', url: url.href }, '*');
    } else {
      window.location.href = url.href;
    }
    return true;
  }

  window.PrototypeData = {
    STORAGE,
    customerOrders,
    rememberSelectedOrder,
    readSelectedOrder,
    resolveCustomerOrder,
    readListState,
    saveListState,
    readDraft,
    saveDraft,
    clearDraft,
    listLogisticsDrafts,
    orderForLogisticsDemand,
    openLogisticsDraft
  };
})();








