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

  function readRecord(no) {
    try {
      return JSON.parse(localStorage.getItem(recordPrefix + no) || 'null');
    } catch (_error) {
      return null;
    }
  }

  function updateRecord(no, changes) {
    try {
      localStorage.setItem(recordPrefix + no, JSON.stringify({ ...readRecord(no), ...changes }));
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

  function makeRows() {
    const base = {
      version: 'V1',
      hasPendingVersion: false,
      customer: '昌富利（厦门）有限公司',
      ourCompany: '厦门建发生生物流有限公司',
      contact: '崔孟妍',
      sourceSystem: 'SSP',
      sourceType: '服务要求',
      sourceNo: 'LR202612010001',
      upstreamDemand: 'GT26Y0222',
      bizType: '出口',
      serviceScope: '运输',
      transportType: '水运',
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
        orders: [order('执行中', 'running', '0009')], lineItems: [{ id: 'L1', name: '花纹卷板', qty: 80, generatedQty: 80, unit: '吨' }], receivedAt: '2026-12-01 10:00', updatedAt: '2026-12-01 10:00',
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
              ['来源类型', '服务要求', '服务要求'],
              ['来源单号', 'LR202612010001', 'LR202612010001'],
              ['当前状态', '执行中', '执行中'],
              ['订单生成进度', '部分生成', '部分生成'],
              ['需求行数', '1', '1'],
              ['客户订单数', '1', '1']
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
              ['是否免保险', '否', '否'],
              ['投保方', '我司（供应商）', '我司（供应商）'],
              ['是否免赔', '否', '否'],
              ['签约方式', '线下签约', '线下签约'],
              ['合同正文类型', '手动上传合同', '手动上传合同']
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
        demandNo: 'XQ202610280032', sourceNo: 'LR202612010002', status: 'pending', progress: 'none', orderCount: 0,
        orders: [], receivedAt: '2026-12-01 09:20', updatedAt: '2026-12-01 09:20'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280033', sourceNo: 'LR202612010003', status: 'rejected', progress: 'none', orderCount: 0,
        orders: [], receivedAt: '2026-12-01 09:30', updatedAt: '2026-12-01 09:30'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280034', sourceNo: 'LR202612010004', status: 'completed', progress: 'complete', orderCount: 1,
        orders: [order('已完成', 'done', '0012')], lineItems: [{ id: 'L1', name: '花纹卷板', qty: 80, generatedQty: 80, unit: '吨' }], receivedAt: '2026-12-01 10:00', updatedAt: '2026-12-01 10:00'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280035', sourceNo: 'LR202612010005', version: 'V2', status: 'received', progress: 'complete', orderCount: 1,
        orders: [order('执行中', 'running', '0010')],
        origin: '上海', destination: 'Port Klang', latestShipmentDate: '2027-01-05',
        lineItems: [
          { id: 'L1', name: '镀锌卷板', qty: 45, generatedQty: 45, unit: '吨' },
          { id: 'L2', name: '彩涂卷板', qty: 20, generatedQty: 20, unit: '吨' }
        ],
        lineCount: 2, receivedAt: '2026-12-01 11:20', updatedAt: '2026-12-01 15:40'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280036', sourceNo: 'LR202612010006', status: 'pending', progress: 'none', orderCount: 0,
        orders: [], origin: '厦门', destination: 'Singapore', latestShipmentDate: '2027-01-10',
        lineItems: [
          { id: 'L1', name: '热轧卷板', qty: 120, generatedQty: 0, unit: '吨' },
          { id: 'L2', name: '冷轧卷板', qty: 60, generatedQty: 0, unit: '吨' },
          { id: 'L3', name: '镀锌卷板', qty: 30, generatedQty: 0, unit: '吨' }
        ],
        lineCount: 3, receivedAt: '2026-12-01 09:40', updatedAt: '2026-12-01 09:40'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280037', sourceNo: 'LR202612010007', status: 'rejected', progress: 'none', orderCount: 0,
        orders: [], origin: '宁波', destination: 'Lagos', latestShipmentDate: '2027-01-12',
        lineItems: [{ id: 'L1', name: '中厚板', qty: 60, generatedQty: 0, unit: '吨' }],
        receivedAt: '2026-12-01 14:10', updatedAt: '2026-12-01 14:10'
      }),
      Object.assign({}, base, {
        demandNo: 'XQ202610280038', sourceNo: 'LR202612010008', version: 'V3', status: 'completed', progress: 'complete', orderCount: 1,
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
        if (record?.detail && !existingNos.has(no)) rows.unshift({ ...base, demandNo: no, orders: [], lineItems: [] });
      });
    } catch (_error) {}

    return rows.map((sample) => {
      const record = readRecord(sample.demandNo);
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
          serviceScope: (detail.serviceScopes || []).join('、'), transportType: detail.serviceItems,
          origin: detail.transportRequirement?.originPort, destination: detail.transportRequirement?.destinationPort,
          latestShipmentDate: detail.transportRequirement?.latestShipmentDate,
          createdDate: detail.system.createdAt.slice(0, 10), updatedAt: detail.system.updatedAt,
          status: detail.status, version: detail.currentVersion, latestVersion: detail.versions.at(-1)?.version,
          paused: detail.paused === true || detail.paused === '是',
          hasPendingVersion: detail.versions.some((version) => version.status === 'pending' && version.type === '版本维护'),
          pendingVersion: null,
          receivedAt: detail.status === 'rejected' ? detail.source.rejectedAt : detail.source.receivedAt,
          lineItems: detail.lines.map((line) => ({ id: line.id, name: line.name, qty: line.required, unit: line.unit }))
        });
      }
      if (record?.rejection) {
        Object.assign(row, { status: 'rejected', receivedAt: record.rejection.at, updatedAt: record.rejection.at });
      }
      const orderProducts = sample.lineItems.filter((line) => line.generatedQty > 0)
        .map((line) => ({ lineId: line.id, name: line.name, qty: line.generatedQty, unit: line.unit }));
      const sampleOrders = sample.orders.map((order) => ({ ...order, products: orderProducts }));
      row.orders = [...sampleOrders, ...(record?.newOrders || [])];
      row.orderCount = row.orders.length;
      row.lineItems = row.lineItems.map((line) => ({
        ...line, generatedQty: row.orders.filter((order) => order.status !== '已取消')
          .flatMap((order) => order.products)
          .filter((product) => product.lineId === line.id)
          .reduce((sum, product) => sum + Number(product.qty || 0), 0)
      }));
      const hasQuantity = row.lineItems.some((line) => line.generatedQty > 0);
      const allGenerated = row.lineItems.every((line) => line.generatedQty >= line.qty);
      row.progress = !hasQuantity ? 'none' : !allGenerated ? 'partial'
        : row.lineItems.some((line) => line.generatedQty > line.qty) ? 'over' : 'complete';
      return row;
    });
  }

  window.DemandData = { makeRows, companyOptions, readReceipt, saveReceipt, readRecord, updateRecord, removeRecord, newDemandNo, resolveOrder, saveOrder, listGeneratedOrderNos };
})();
