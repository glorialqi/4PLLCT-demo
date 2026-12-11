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
      projectNo: '', tradeTerm: 'CIF', contact: '', phone: '', email: '', remark: ''
, contract: { status: '' }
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
      projectNo: '', tradeTerm: 'FOB', contact: '', phone: '', email: '', remark: ''
, contract: { status: '' }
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
    ['FCO202612010008', '待履约', '已确认', '已生效', 60],
    ['FCO202612010009', '履约中', '已确认', '已生效', 40],
    ['FCO202612010010', '履约中', '已确认', '已生效', 40],
    ['FCO202612010011', '履约中', '已确认', '已生效', 80],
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
    const routeState = JSON.parse(JSON.stringify(demandAlignedRouteState));
    routeState.routes[0].isCqd = '否';
    if (newVersionOrderNos.includes(no)) {
      Object.assign(routeState.routes[0], { containsLashing: '否', laycanStart: '2026-12-05', laycanEnd: '2026-12-08' });
    }
    const item = routeState.routes[0].items[0];
    const arrangedQty = no.endsWith('017') ? 40 : generatedQty;
    const hasEffectiveDelegation = ['履约中', '已完结'].includes(status);
    if (arrangedQty) {
      item.arrangedQty = arrangedQty;
      item.logisticsDemandNo = 'FLR202612010001';
    }
    if (no.endsWith('016')) {
      item.standardQty = item.grossWeight = 60;
      item.goodsValueAmount = 32700;
      routeState.routes[0].items.push({
        ...item, id: 'P0', sourceProductId: 'P0', name: '彩涂卷板', description: '彩涂卷板',
        englishName: 'Color-coated Steel Coil', standardQty: 20, grossWeight: 20, goodsValueAmount: 10900
      });
      const freight = {
        feeItem: '海运费', taxRate: 0, ppcc: 'PP', currency: 'CNY', quantity: 80, unit: '吨',
        exchangeRate: 1, routeIds: [routeState.routes[0].id], actualProcurement: '是'
      };
      routeState.estimatedReceivables.push({
        ...freight, id: 'receivable-freight', settlementObject: '昌富利（厦门）有限公司',
        unitPrice: 100, originalAmount: 8000, localAmount: 8000
      });
      routeState.estimatedPayables.push({
        ...freight, id: 'payable-freight', settlementObject: '厦门港务物流有限公司',
        unitPrice: 80, originalAmount: 6400, localAmount: 6400
      });
    }
    customerOrders[no] = {
      no,
      orderVersion: '1.0',
      hasNewVersion: newVersionOrderNos.includes(no),
      newVersion: newVersionOrderNos.includes(no) ? '2.0' : '',
      status,
      orderConfirmationStatus: confirmationStatus,
      orderGoodsQuantity: 80,
      generatedLogisticsDemandQuantity: arrangedQty,
      fulfilledQuantity: hasEffectiveDelegation ? arrangedQty : 0,
      hasEffectiveDelegation,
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
      sourceType: no.endsWith('008') ? '手动创建' : '客户需求单',
      sourceNo: no.endsWith('008') ? '' : 'XQ202610280031',
      routeState,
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

  function buildFullComparisonOrder(newVersion) {
    const no = 'FCO202612010019';
    const date = newVersion ? '2026-12-02' : '2026-12-01';
    const customer = newVersion ? '中国重汽集团' : '昌富利（厦门）有限公司';
    const contact = newVersion ? '李娟' : '崔孟妍';
    const email = newVersion ? 'LJ@chinacnd.com' : 'CMY@chinacnd.com';
    const standardUnit = newVersion ? '箱' : '吨';
    const currency = newVersion ? 'USD' : 'CNY';
    const serviceScope = newVersion ? ['运输', '仓储'] : ['运输', '报关'];
    const primary = newVersion ? {
      name: '精密电子元器件', description: '防潮防震', englishName: 'Electronic Components', cargoDescription: '特货',
      standardQty: 48, pieceCount: 24, pieceCountUnit: '箱', packageQuantity: 24, packageUnit: '箱',
      grossWeight: 12600, grossWeightUnit: 'kg', volume: 56, volumeUnit: 'CBM', pieceWeight: '525 kg/箱',
      specDimensions: '1000 × 800 × 700 mm', heightDescription: '限高 1.4 m', overRate: 5, underRate: 3,
      goodsValueUnitPrice: 230, goodsValueAmount: 11040, tradeContractNo: 'TC-20261202-019', tradeContractType: '框架合同'
    } : {
      name: '花纹卷板', description: '钢带加固', englishName: 'Checkered Steel Coil', cargoDescription: '普货',
      standardQty: 60, pieceCount: 8, pieceCountUnit: '件', packageQuantity: 8, packageUnit: '托盘',
      grossWeight: 60, grossWeightUnit: '吨', volume: 32, volumeUnit: 'm³', pieceWeight: '7.5 吨/件',
      specDimensions: '1200 × 900 × 900 mm', heightDescription: '限高 1.8 m', overRate: 10, underRate: 8,
      goodsValueUnitPrice: 545, goodsValueAmount: 32700, tradeContractNo: 'TC-20261201-019', tradeContractType: '销售合同'
    };
    const product = (id, changes) => ({
      ...primary, id, sourceProductId: id, standardUnit, goodsValueCurrency: currency, ...changes
    });
    const firstProduct = product('P1', {});
    const secondProduct = product('P2', newVersion
      ? { name: '新能源汽车动力电池模组', description: '电池模块单独包装', englishName: 'EV Battery Module', standardQty: 12, goodsValueAmount: 2760 }
      : { name: '彩涂卷板', description: '防水包装', englishName: 'Color-coated Steel Coil', standardQty: 25, goodsValueAmount: 13625 });
    const extraProduct = newVersion
      ? product('P4', { name: '智能储能柜整机', description: '木箱固定', englishName: 'Energy Storage Cabinet', standardQty: 6, goodsValueAmount: 1380 })
      : product('P3', { name: '镀锌卷板', description: '托架固定', englishName: 'Galvanized Steel Coil', standardQty: 10, goodsValueAmount: 5450 });
    const firstRoute = {
      id: 'R1', no: 'FW20261201001', collapsed: false,
      ...(newVersion ? {
        type: '航空', shipmentCategory: '集装箱', origin: '厦门高崎机场', destination: '吉隆坡国际机场',
        originRegion: '福建省／厦门市', destinationRegion: '马来西亚／雪兰莪', originType: '机场', destinationType: '机场',
        originDetail: '国际货站东区', destinationDetail: '货站 2 号库', originContact: '陈一一', originContactPhone: '0592-5550191',
        destinationContact: '李娟', destinationContactPhone: '0592-5550192', latestArrival: '2026-12-11', expectDispatch: '2026-12-08',
        etd: '2026-12-09', eta: '2026-12-10', supplier: '厦门航空', bookingManager: '庄巧玲', bookingRemarks: '预留优先货位',
        specialNotes: '温湿度监控', operationRequirements: ['报关', '地面服务'], airRoute: '厦门－吉隆坡',
        airInternalOrderNo: 'HAWB261219', airlineMasterNo: '731-26120191', customerOrderNo: 'CARGO-261219', consignee: '吉隆坡货运代理',
        mailRecipients: [{ name: contact, email }],
        parties: { shipperName: '厦门航空货站', consigneeName: '吉隆坡货运代理', notifyName: '昌富利调度',
          shipperInfo: '高崎机场货站东区', consigneeInfo: '吉隆坡机场货站 2 号库', notifyInfo: '空运调度组 0592-5550190' }
      } : {
        type: '水运', shipmentCategory: '件杂', shippingType: '国际航运', origin: '厦门', destination: 'Klang Westport',
        originPort: '厦门', destinationPort: 'Klang Westport', originRegion: '亚洲／中国', destinationRegion: '亚洲／马来西亚',
        originType: '港口', destinationType: '港口', originTerminal: '海沧码头', destinationTerminal: '西港码头',
        originDetail: '海沧港区 3 号泊位', destinationDetail: '巴生西港散杂货区', originContact: '鲤鱼旗', originContactPhone: '0592-5550193',
        destinationContact: '崔孟妍', destinationContactPhone: '0592-5550194', loadingTerms: 'FO', dischargeTerms: 'LO',
        originServiceTerms: '港到港', destinationServiceTerms: '码头交货', latestShipmentDate: '2026-12-15',
        etd: '2026-12-13', eta: '2026-12-19', isCqd: '否', directSailing: '否', containsLashing: '否',
        vesselCertificate: '船级社证书', vesselAge: '不超过 15 年', laycanStart: '2026-12-12', laycanEnd: '2026-12-15',
        attachmentTerms: '附港口装卸清单', bookingRemarks: '开船前一天进港', commissionRate: 10, specialNotes: '按件吊装',
        supplier: '中波轮船有限公司', bookingManager: '梁露', bookingMethod: '船公司箱(COC)', solicitationMethod: '我司揽货',
        splitMode: '整批', packingMethod: '散件装载', mailRecipients: [{ name: contact, email }],
        parties: { shipperName: '昌富利（厦门）有限公司', consigneeName: '巴生西港收货人', notifyName: '海运单证组',
          shipperInfo: '厦门海沧港区', consigneeInfo: '巴生西港仓库', notifyInfo: '海运单证组 0592-5550195' }
      }),
      items: [firstProduct, extraProduct].map((item) => ({
        ...item, billedQty: newVersion ? 24 : 8, billedUnit: newVersion ? '箱' : '吨'
      }))
    };
    const secondRoute = {
      id: 'R2', no: 'FW20261201002', collapsed: false,
      ...(newVersion ? {
        type: '水运', shipmentCategory: '集装箱', shippingType: '国内航运', origin: '厦门', destination: '上海',
        originPort: '厦门', destinationPort: '上海', originTerminal: '嵩屿码头', destinationTerminal: '洋山码头',
        originRegion: '福建省／厦门市海沧区', destinationRegion: '上海市／浦东新区',
        agent: '中远海运', agentCode: 'COSCO', agentSalesperson: '陈一一', receivingPlace: '厦门海沧港区',
        receivingRegion: '福建省／厦门市', receivingDetail: '集装箱堆场 8 号', deliveryPlace: '上海洋山港区',
        deliveryRegion: '上海市／浦东新区', deliveryDetail: '洋山港交付区', bookingMethod: '货主自备箱(SOC)',
        solicitationMethod: '代理揽货', packingMethod: '整箱运输(FCL)', latestShipmentDate: '2026-12-14'
      } : {
        type: '汽运', shipmentCategory: '散货', origin: '厦门仓库', destination: '泉州配送中心', originRegion: '福建省／厦门市',
        destinationRegion: '福建省／泉州市', agent: '厦门港务物流有限公司', agentCode: 'XMWL', agentSalesperson: '梁露',
        receivingPlace: '厦门仓库', receivingRegion: '福建省／厦门市集美区', receivingDetail: '库房 A 区',
        deliveryPlace: '泉州配送中心', deliveryRegion: '福建省／泉州市晋江市', deliveryDetail: '配送中心 1 号月台',
        expectDispatch: '2026-12-07'
      }),
      items: [{
        ...secondProduct, id: 'R2-item', billedQty: newVersion ? 12 : 25, billedUnit: standardUnit,
        ...(newVersion ? { sourceProductId: 'P1', linkedRouteId: 'R1', linkedItemId: 'P1', linkedQty: 12 } : {})
      }]
    };
    const fee = (direction) => {
      const receivable = direction === 'receivable';
      const unitPrice = newVersion ? (receivable ? 28 : 18) : (receivable ? 120 : 85);
      const quantity = newVersion ? 48 : 60;
      const exchangeRate = newVersion ? 7.1 : 1;
      return {
        id: direction + '-main', feeItem: newVersion ? (receivable ? '仓储费' : '港杂费') : (receivable ? '海运费' : '运输费'),
        settlementObject: receivable ? customer : firstRoute.supplier, taxRate: newVersion ? 6 : 0, ppcc: newVersion ? 'CC' : 'PP',
        unitPrice, currency, quantity, unit: standardUnit, containerType: newVersion ? '40HQ' : '20GP',
        originalAmount: unitPrice * quantity, exchangeRate, localAmount: Number((unitPrice * quantity * exchangeRate).toFixed(2)),
        routeIds: [newVersion ? 'R2' : 'R1'], invoiceType: newVersion ? '普票' : '专票',
        actualProcurement: newVersion ? '否' : '是', remark: newVersion ? '按新版报价结算' : '按首版报价结算'
      };
    };
    const extraFee = (direction) => ({
      ...fee(direction), id: direction + (newVersion ? '-warehouse' : '-customs'),
      feeItem: newVersion ? '运输费' : '报关代理费', routeIds: [newVersion ? 'R1' : 'R2']
    });
    const orderProducts = [firstProduct, secondProduct, extraProduct];
    const orderGoodsQuantity = orderProducts.reduce((total, item) => total + item.standardQty, 0);
    return {
      no, orderVersion: newVersion ? '2.0' : '1.0', hasNewVersion: !newVersion, newVersion: newVersion ? '' : '2.0',
      status: newVersion ? '创建' : '待履约', orderConfirmationStatus: '未确认', sourceType: '客户需求单',
      sourceNo: 'XQ202612010019', versionSourceType: newVersion ? 'SSP' : '客户需求单',
      versionSourceNo: newVersion ? 'SSP-FCO202612010019-V2' : 'XQ202612010019',
      creator: newVersion ? 'SSP' : '李琛', createdAt: date + ' 09:20', effectiveAt: newVersion ? '' : date + ' 10:30',
      submittedAt: newVersion ? date + ' 09:20' : '', orderGoodsQuantity,
      goods: orderProducts.map(({ name }) => name).join('、'), total: orderGoodsQuantity + ' ' + standardUnit,
      origin: firstRoute.origin, destination: firstRoute.destination, transportType: firstRoute.type, loadType: firstRoute.shipmentCategory,
      sales: newVersion ? '庄巧玲' : '李琛', department: newVersion ? '物流运营部' : '钢材一部',
      accountingGroup: newVersion ? '物流运营核算组' : '钢材一部', company: newVersion ? '厦门建发物流有限公司' : '厦门建发生生物流有限公司',
      businessUnit: newVersion ? '供应链物流科技' : '昌富利（厦门）', customer, contact, email,
      settlementHeader: newVersion ? '中国重汽集团有限公司' : '昌富利（厦门）有限公司',
      customerType: newVersion ? '外部客户' : '内部客户', principalOrg: newVersion ? '' : '昌富利（厦门）',
      phone: newVersion ? '18512345679' : '18512345678', businessType: newVersion ? '进口' : '出口', businessDate: date,
      projectNo: newVersion ? 'GT26Y0319' : 'GT26Y0219', consignments: [newVersion ? 'KH-20261202-019' : 'KH-20261201-019'],
      tradeTerm: newVersion ? 'CIF' : 'FOB', serviceScope, remark: newVersion ? '按空海联运方案执行' : '按海运及短驳方案执行',
      formFields: { '内部客户所属部门': newVersion ? '' : '物流运营部', '是否指定运输方式': newVersion ? '是' : '否' },
      routeState: {
        viewMode: 'card', activeTab: 0, routes: [firstRoute, secondRoute], orderProducts, serviceScope,
        serviceRequirements: newVersion ? { 仓储: [{ ids: ['P1'], quantities: { P1: 12 }, note: '预约恒温仓' }] }
          : { 报关: [{ ids: ['P1'], quantities: { P1: 20 }, note: '随单报关' }] },
        estimatedReceivables: [fee('receivable'), extraFee('receivable')],
        estimatedPayables: [fee('payable'), extraFee('payable')]
      },
      contract: newVersion ? {
        no: 'CRM-202612020019', version: 'V2.0', status: '待签约', createContract: 'y',
        bodyType: 'system_auto_generate', signMethod: 'E建签签约', signDateTop: '2026-12-07', reclaim: 'y',
        counterpartyName: contact, counterpartyPhone: '18512345679', counterpartyAddress: '厦门市湖里区高崎国际机场', counterpartyEmail: email,
        jurisdiction: '商事仲裁', court: '厦门仲裁委员会', ourCompany: '厦门建发物流有限公司',
        supplierSealName: '合同专用章', ourSigner: '庄巧玲', supplierNeedKey: 'y'
      } : { status: '未生成', createContract: 'n', bodyType: 'manual_upload', signMethod: '线下签约', reclaim: 'n', supplierNeedKey: 'n' }
    };
  }

  const fullComparisonOrder = buildFullComparisonOrder(false);
  customerOrders[fullComparisonOrder.no] = fullComparisonOrder;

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
    return readSelectedOrder(no) || customerOrders[no] || window.DemandData?.resolveOrder(no) || null;
  }

  function customerOrderConfirmationStatus(order) {
    const status = order.orderConfirmationStatus ?? order.confirmationStatus;
    if (status === '已确认') return '已确认';
    if (status === '未确认' || status === '待确认' || status === '') return '未确认';
    return ['履约中', '已完结'].includes(order.status) ? '已确认' : '未确认';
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
  const serviceRequirementPlansKey = 'ct:serviceRequirementPlans';

  function customerOrderArrangementStatus(order) {
    if (!order || !['待履约', '履约中', '已完结'].includes(order.status)) return '';
    const total = Number(order.orderGoodsQuantity);
    const arranged = Number(order.generatedLogisticsDemandQuantity);
    if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(arranged)) return '';
    if (arranged <= 0) return '待安排';
    return arranged < total ? '部分安排' : '已安排';
  }

  function customerOrderDisplayStatus(order) {
    const status = order?.status || '';
    if (status === '待履约' || status === '履约中') {
      return customerOrderArrangementStatus(order) || '待安排';
    }
    return status;
  }

  function listServiceRequirementPlans() {
    const plans = readJson(localStorage, serviceRequirementPlansKey);
    return Array.isArray(plans) ? plans : [];
  }

  function syncServiceRequirementPlan(order) {
    const arrangementStatus = customerOrderArrangementStatus(order);
    if (!order?.no || !arrangementStatus) return { error: '当前订单不在可同步的安排状态。' };
    if (window.PrototypeAccess && !window.PrototypeAccess.can('customerOrders.edit')) {
      return { error: '当前角色没有同步服务要求方案的权限。' };
    }
    if (!navigator.onLine) return { error: '网络连接已断开，恢复后请重试。' };
    const routeState = order.routeState || {};
    const plans = listServiceRequirementPlans();
    const previous = plans.find((plan) => plan.orderNo === order.no);
    const unit = String(order.total || '').replace(/^[\d.]+\s*/, '') || routeState.orderProducts?.[0]?.standardUnit || '';
    const plan = {
      no: previous?.no || 'SRP-' + order.no,
      orderNo: order.no,
      orderVersion: order.orderVersion || '1.0',
      orderStatus: order.status,
      arrangementStatus,
      customer: order.customer,
      sourceNo: order.creationSourceNo || order.sourceNo || '',
      serviceScope: order.serviceScope || [],
      goods: order.goods,
      total: Number(order.orderGoodsQuantity),
      arranged: Math.max(0, Number(order.generatedLogisticsDemandQuantity)),
      unit,
      origin: order.origin,
      destination: order.destination,
      transportType: order.transportType,
      loadType: order.loadType,
      products: routeState.orderProducts?.length
        ? routeState.orderProducts
        : (routeState.routes || []).flatMap((route) => route.items || []).filter((item) => !item.linkedItemId),
      routes: routeState.routes || [],
      serviceRequirements: routeState.serviceRequirements || {},
      syncedAt: new Date().toISOString()
    };
    if (!writeJson(localStorage, serviceRequirementPlansKey, [plan, ...plans.filter((item) => item.orderNo !== order.no)])) {
      return { error: '服务要求方案保存失败，请重试。' };
    }
    return { plan };
  }

  const logisticsSourceFields = {
    no: '客户订单编号',
    customer: '客户',
    customerType: '客户类型',
    settlementHeader: '客户结算抬头',
    ourCompany: '我方公司',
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
    sourceType: '订单创建类型'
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
    if (!order?.no || window.CustomerOrderVersions?.locked(order.no)) return false;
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
    fullComparisonOrderNo: fullComparisonOrder.no,
    buildFullComparisonOrder,
    rememberSelectedOrder,
    readSelectedOrder,
    resolveCustomerOrder,
    customerOrderConfirmationStatus,
    customerOrderArrangementStatus,
    customerOrderDisplayStatus,
    readListState,
    saveListState,
    readDraft,
    saveDraft,
    clearDraft,
    listLogisticsDrafts,
    listServiceRequirementPlans,
    syncServiceRequirementPlan,
    orderForLogisticsDemand,
    openLogisticsDraft
  };
})();








