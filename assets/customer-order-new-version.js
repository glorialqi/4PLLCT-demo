(function () {
  'use strict';

  const markup = `
  <div class="merge-drawer-backdrop" id="newVersionDrawer" hidden>
    <aside class="merge-drawer new-version-drawer" role="dialog" aria-modal="true" aria-labelledby="newVersionDrawerTitle">
      <header class="merge-drawer-head">
        <div class="merge-drawer-title-wrap">
          <span class="merge-drawer-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4v13H6z"/><path d="M15 3.5v4h4M9 12h6M9 16h4"/></svg></span>
          <div><h2 class="merge-drawer-title" id="newVersionDrawerTitle">查看新版本<span class="new-version-help" tabindex="0" role="img" aria-label="来源系统 SSP 完成版本维护后生成客户订单新版本。列表仍展示执行中的版本，以下仅展示有变化的字段及商品明细。" data-tooltip="来源系统 SSP 完成版本维护后生成客户订单新版本。列表仍展示执行中的版本，以下仅展示有变化的字段及商品明细。">?</span></h2><span class="new-version-drawer-caption" id="newVersionDrawerCaption"></span></div>
        </div>
        <button class="merge-drawer-close" id="newVersionDrawerClose" type="button" aria-label="关闭新版本">×</button>
      </header>
      <div class="merge-drawer-body" id="newVersionDrawerBody"></div>
      <footer class="merge-drawer-foot new-version-drawer-foot">
        <button class="btn primary" id="submitNewVersionBtn" type="button">提交</button>
      </footer>
    </aside>
  </div>
  `;

  const escapeNewVersionText = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const versionLabel = (value) => 'V' + String(value).replace(/^V/i, '');
  let drawer;
  let caption;
  let body;
  let closeButton;
  let submitButton;
  let returnFocus;
  let toastTimer;

  function getVersionInfo(order) {
    const newVersion = versionLabel(order.newVersion || order.orderVersion || order.version || '1.0');
    return {
      hasNewVersion: order.hasNewVersion ?? (Boolean(order.newVersion) || Number.parseFloat(newVersion.slice(1)) > 1),
      activeVersion: versionLabel(order.activeVersion || '1.0'),
      newVersion,
      newVersionStatus: order.newVersionStatus || '创建',
      sourceSystem: order.versionSource || 'SSP',
      submittedAt: order.newVersionSubmittedAt || (order.no.endsWith('017') ? '2026-12-01 14:40' : '2026-12-01 14:30')
    };
  }

  function renderComparison(orderNo, { activeVersion, newVersion, newVersionStatus, sourceSystem, submittedAt }) {
    caption.textContent = orderNo + ' · 来源系统 ' + sourceSystem + ' · 版本下发时间：' + submittedAt;

    const fieldGroups = [
      {
        title: '客户与4PL组织信息',
        fields: [
          ['客户联系人', '崔孟妍', '李娟'],
          ['客户联系人邮箱', 'CMY@chinacnd.com', 'LJ@chinacnd.com']
        ]
      },
      {
        title: '服务与运输要求',
        fields: [
          ['目的港', 'Klang Westport', 'Port Klang'],
          ['卸货条款', 'LO', 'LINER TERMS'],
          ['佣金比例', '10%', '12%'],
          ['邮件接收人 + 邮箱', '崔孟妍（CMY@chinacnd.com）、李娟（LJ@chinacnd.com）', '李娟（LJ@chinacnd.com）']
        ]
      }
    ];
    const fieldSections = fieldGroups.map((group) => {
      const rows = group.fields
        .filter(([, before, after]) => String(before) !== String(after))
        .map(([field, before, after]) =>
          '<tr><td>' + escapeNewVersionText(field) + '</td><td>' + escapeNewVersionText(before || '--') + '</td><td>' + escapeNewVersionText(after || '--') + '</td></tr>'
        ).join('');
      if (!rows) return '';
      return '<section class="new-version-compare-section">' +
        '<h3 class="new-version-compare-title">' + escapeNewVersionText(group.title) + '</h3>' +
        '<div class="new-version-table-wrap"><table class="new-version-compare-table"><thead><tr><th class="field-col">字段</th><th>变更前（' + escapeNewVersionText(activeVersion) + ' 执行中）</th><th>变更后（' + escapeNewVersionText(newVersion + ' ' + newVersionStatus) + '）</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</section>';
    }).join('');

    const products = [
      { version: activeVersion + ' · 执行中', changeType: '变更前', name: '花纹卷板', description: '花纹卷板--', nameEn: 'Checkered Steel Coil', qty: '80', unit: '吨', packageQty: '80', packageUnit: '吨', pieceWeight: '10吨', spec: '1', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '545', amount: '43,600.00', currency: '人民币', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同' },
      { version: newVersion + ' · ' + newVersionStatus, changeType: '变更', name: '花纹卷板', description: '花纹卷板--', nameEn: 'Checkered Steel Coil', qty: '100', unit: '吨', packageQty: '100', packageUnit: '吨', pieceWeight: '10吨', spec: '1', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '545', amount: '54,500.00', currency: '人民币', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同' },
      { version: activeVersion + ' · 执行中', changeType: '删除', name: '彩涂卷板', description: '彩涂卷板--', nameEn: 'Color-coated Steel Coil', qty: '30', unit: '吨', packageQty: '30', packageUnit: '吨', pieceWeight: '8吨', spec: '1.2', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '600', amount: '18,000.00', currency: '人民币', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同' },
      { version: newVersion + ' · ' + newVersionStatus, changeType: '新增', name: '镀锌卷板', description: '镀锌卷板--', nameEn: 'Galvanized Steel Coil', qty: '20', unit: '吨', packageQty: '20', packageUnit: '吨', pieceWeight: '9吨', spec: '1.5', layerHeight: '--', overRate: '10%', underRate: '10%', unitPrice: '580', amount: '11,600.00', currency: '人民币', contractNo: 'FGQXE230927QDC-AC-CFL', contractType: '销售合同' }
    ];
    const changeClass = (type) => type === '新增' ? 'is-added' : type === '删除' ? 'is-removed' : type === '变更' ? 'is-changed' : 'is-before';
    const productRows = products.map((item) =>
      '<tr class="' + (String(item.version).indexOf(newVersion) === 0 ? 'is-new-version' : '') + '">' +
        '<td><span class="new-version-version-chip">' + escapeNewVersionText(item.version) + '</span><br><span class="new-version-change-tag ' + changeClass(item.changeType) + '">' + escapeNewVersionText(item.changeType) + '</span></td>' +
        '<td><strong class="new-version-product-name">' + escapeNewVersionText(item.name) + '</strong><span class="new-version-product-muted">' + escapeNewVersionText(item.description) + '</span><span class="new-version-product-muted">' + escapeNewVersionText(item.nameEn) + '</span></td>' +
        '<td><strong>' + escapeNewVersionText(item.qty) + ' ' + escapeNewVersionText(item.unit) + '</strong><span class="new-version-product-muted">包装 ' + escapeNewVersionText(item.packageQty) + ' ' + escapeNewVersionText(item.packageUnit) + '</span></td>' +
        '<td><span>单件重量 ' + escapeNewVersionText(item.pieceWeight) + '</span><span class="new-version-product-muted">规格 ' + escapeNewVersionText(item.spec) + '</span><span class="new-version-product-muted">层高 ' + escapeNewVersionText(item.layerHeight) + '</span></td>' +
        '<td><span>溢装 ' + escapeNewVersionText(item.overRate) + ' / 短装 ' + escapeNewVersionText(item.underRate) + '</span><span class="new-version-product-muted">单价 ' + escapeNewVersionText(item.unitPrice) + '</span><strong class="new-version-product-muted">金额 ' + escapeNewVersionText(item.amount) + ' ' + escapeNewVersionText(item.currency) + '</strong></td>' +
        '<td><span>' + escapeNewVersionText(item.contractNo) + '</span><span class="new-version-product-muted">' + escapeNewVersionText(item.contractType) + '</span></td>' +
      '</tr>'
    ).join('');

    body.innerHTML =
      fieldSections +
      '<section class="new-version-compare-section">' +
        '<h3 class="new-version-compare-title">商品明细（列表）</h3>' +
        '<div class="new-version-table-wrap"><table class="new-version-compare-table new-version-product-table" aria-label="商品明细版本对比"><thead><tr><th>版本/变更</th><th>商品信息</th><th>数量/包装</th><th>重量/规格</th><th>费率/金额</th><th>合同信息</th></tr></thead><tbody>' + productRows + '</tbody></table></div>' +
      '</section>';
  }

  function close() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    returnFocus?.focus();
  }

  function createDrawer() {
    document.body.insertAdjacentHTML('beforeend', markup);
    drawer = document.getElementById('newVersionDrawer');
    caption = document.getElementById('newVersionDrawerCaption');
    body = document.getElementById('newVersionDrawerBody');
    closeButton = document.getElementById('newVersionDrawerClose');
    submitButton = document.getElementById('submitNewVersionBtn');
    closeButton.addEventListener('click', close);
    drawer.addEventListener('click', (event) => {
      if (event.target === drawer) close();
    });
    drawer.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
      if (event.key !== 'Tab') return;
      const focusable = drawer.querySelectorAll('button:not(:disabled), [tabindex="0"]');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (document.activeElement !== (event.shiftKey ? first : last)) return;
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    });
    submitButton.addEventListener('click', () => {
      if (drawer.hidden) return;
      close();
      const toast = document.getElementById('toast');
      if (!toast) return;
      clearTimeout(toastTimer);
      toast.textContent = '客户订单新版本已提交';
      toast.classList.add('show');
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
    });
  }

  function open(order, trigger) {
    if (!order?.no) return;
    const version = getVersionInfo(order);
    if (!version.hasNewVersion) return;
    if (!drawer) createDrawer();
    returnFocus = trigger;
    renderComparison(order.no, version);
    drawer.hidden = false;
    body.scrollTop = 0;
    closeButton.focus();
  }

  window.CustomerOrderNewVersion = { getVersionInfo, open };
})();
