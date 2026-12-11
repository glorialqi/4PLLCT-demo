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
    if (window.CustomerOrderVersions?.locked(order.no)) {
      notify('客户订单存在进行中的修改单，无法' + (arrangement ? '发起物流安排' : '填写物流需求') + '。', 'error');
      return false;
    }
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
    if (arrangement && !routeState?.routes?.length) {
      const { number, unit } = parseQuantityText(order.total);
      const product = { id: 'P1', name: order.goods, standardQty: number, standardUnit: unit };
      routeState = {
        orderProducts: order.goods ? [product] : [],
        routes: transportRoutesFor(order).map((route, index) => ({
          id: 'R' + (index + 1), type: route.type, shipmentCategory: route.load,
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

  function delegationsFor(no) {
    const order = window.CustomerOrderVersions.info(no).active;
    if (!order) return [];
    const drafts = window.PrototypeData.listLogisticsDrafts()
      .filter((entry) => entry.order.no === no && entry.arrangement);
    if (!drafts.length && Number(order.generatedLogisticsDemandQuantity) > 0) {
      return [{ no: 'WT-' + no, order, sample: true }];
    }
    return drafts;
  }

  function viewDelegations(no) {
    let backdrop = document.getElementById('orderDelegationDrawer');
    if (!backdrop) {
      document.body.insertAdjacentHTML('beforeend', '<div class="merge-drawer-backdrop" id="orderDelegationDrawer" hidden>' +
        '<aside class="merge-drawer order-history-drawer" role="dialog" aria-modal="true" aria-labelledby="orderDelegationTitle">' +
        '<header class="merge-drawer-head"><h2 class="merge-drawer-title" id="orderDelegationTitle">物流委托列表</h2>' +
        '<button class="merge-drawer-close" type="button" aria-label="关闭物流委托列表">×</button></header>' +
        '<div class="merge-drawer-body"></div></aside></div>');
      backdrop = document.getElementById('orderDelegationDrawer');
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop || event.target.closest('.merge-drawer-close')) backdrop.hidden = true;
      });
      backdrop.addEventListener('keydown', (event) => { if (event.key === 'Escape') backdrop.hidden = true; });
    }
    const body = backdrop.querySelector('.merge-drawer-body');
    body.replaceChildren();
    const delegations = delegationsFor(no);
    if (!delegations.length) body.textContent = '当前订单暂无物流委托。';
    for (const entry of delegations) {
      const item = document.createElement('details');
      const title = document.createElement('summary');
      const routes = transportRoutesFor(entry.order);
      title.textContent = entry.no + ' · 运输委托 · ' + routes.length + ' 个任务';
      item.append(title);
      routes.forEach((route) => {
        const info = document.createElement('p');
        info.textContent = '服务要求 ' + route.no + ' · ' + route.from + ' → ' + route.to;
        item.append(info);
      });
      body.append(item);
    }
    backdrop.hidden = false;
    backdrop.querySelector('button').focus();
  }

  window.CustomerOrderLogistics = {
    getAvailability, transportRoutesFor, fillDemand, startArrangement,
    hasDelegations: (no) => delegationsFor(no).length > 0, viewDelegations
  };
})();
