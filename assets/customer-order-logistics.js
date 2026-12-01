(function () {
  'use strict';

  const ROUTE_MAP = {
    'CO-20260904-BREAKBULK': [
      { no: 1, from: '青岛港件杂货码头', to: '东非蒙巴萨港', type: '水运', load: '件杂货' },
      { no: 2, from: '东非蒙巴萨港', to: '内罗毕堆场', type: '汽运', load: '件杂货' }
    ],
    'FCO202610270008': [
      { no: 1, from: '青岛港', to: '上海港', type: '水运', load: '件杂货' },
      { no: 2, from: '上海港', to: '太仓港', type: '水运', load: '件杂货' }
    ],
    'FCO202610270002': [
      { no: 1, from: '青岛港', to: '日照港', type: '水运', load: '散货' },
      { no: 2, from: '日照港', to: '岚山港', type: '水运', load: '散货' },
      { no: 3, from: '岚山港', to: '连云港', type: '铁运', load: '散货' }
    ]
  };

  const parseQuantityText = (value) => {
    const match = String(value || '').trim().match(/^([0-9.]+)[ ]*(.*)$/);
    if (!match) return { number: 0, unit: '' };
    return { number: Number(match[1]) || 0, unit: match[2] || '' };
  };
  function getRemainingQuantity(order) {
    if (order.unscheduled) return parseQuantityText(order.unscheduled);
    const { number, unit } = parseQuantityText(order.total);
    const total = Number(order.orderGoodsQuantity ?? number);
    const arranged = Number(order.generatedLogisticsDemandQuantity ?? 0);
    return { number: Math.max(0, total - arranged), unit };
  }

  function transportRoutesFor(order, fallback = '散货') {
    return ROUTE_MAP[order.no] || [{
      no: 1, from: order.origin || '起运地', to: order.destination || '目的地',
      type: order.transportType || '水运', load: order.loadType || fallback
    }];
  }

  function getAvailability(order) {
    const inFulfillment = ['待履约', '履约中'].includes(order.status);
    const open = order.arrangementStatus
      ? ['待安排', '部分安排'].includes(order.arrangementStatus)
      : getRemainingQuantity(order).number > 0;
    const fill = inFulfillment && open;
    return { fill, arrange: fill && (order.serviceScope || []).includes('运输') };
  }

  const canCreate = () => !window.PrototypeAccess || window.PrototypeAccess.can('logistics.create');

  function openDemand(order, notify, { arrangement = false, useCurrentValues = false } = {}) {
    if (!canCreate()) return window.PrototypeAccess.deny(arrangement ? '发起物流安排' : '创建物流需求');
    const availability = getAvailability(order);
    if (!(arrangement ? availability.arrange : availability.fill)) return false;
    const data = window.PrototypeData;
    const fields = useCurrentValues ? {} : data.readDraft(order.no)?.fields || {};
    let routeState = order.routeState;
    if (!useCurrentValues) {
      try {
        routeState = JSON.parse(fields['运输线路数据'] || sessionStorage.getItem('ct:customerOrderProducts:' + order.no)) || routeState;
      } catch (error) { /* Fall back to the current order routes. */ }
    }
    if (arrangement && !Array.isArray(routeState?.routes)) {
      const { number, unit } = parseQuantityText(order.total);
      const product = { id: "P1", name: order.goods, standardQty: number, standardUnit: unit };
      routeState = {
        orderProducts: order.goods ? [product] : [],
        routes: transportRoutesFor(order).map((route, index) => ({
          id: "R" + (index + 1), type: route.type, shipmentCategory: route.load,
          origin: route.from, destination: route.to,
          items: index === 0 && order.goods ? [product] : []
        }))
      };
    }
    const created = data.openLogisticsDraft(data.orderForLogisticsDemand(order, fields, routeState), { arrangement });
    if (!created) notify('物流需求单创建失败，请重试', 'error');
    return created;
  }

  function fillDemand(order, notify, options) {
    return openDemand(order, notify, options);
  }

  function startArrangement(order, notify, options) {
    return openDemand(order, notify, { ...options, arrangement: true });
  }

  window.CustomerOrderLogistics = { getAvailability, transportRoutesFor, fillDemand, startArrangement };
})();
