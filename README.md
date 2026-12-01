# 昌富利件杂场景 · 4PL 单据流转原型

本套原型直接复用 `D:\codex\3.0页面优化` 的原始视觉资产、组件样式、按钮规范与业务页面，确保页面样式和按钮与 3.0 版本一致。客户需求单列表和详情已按参考图片更新为“测试 勿用 0714 / 盘螺”示例数据；其余业务页面继续保留 3.0 演示数据。页面 DOM、按钮状态与交互实现不变。

## 统一入口

打开 `index.html`。左侧菜单包含：

- 股份控制塔：服务要求下发（来源说明）
- 4PL 控制塔：客户需求单列表 / 详情
- 4PL 控制塔：客户订单列表 / 详情
- 4PL 控制塔：物流需求单列表 / 详情

## 原始页面文件

| 页面 | 原始文件 |
| --- | --- |
| 客户需求单列表 | `pages/customer-demand-list-prototype.html` |
| 客户需求单详情 | `pages/customer-demand-detail-v3-prototype.html` |
| 客户订单列表 | `pages/customer-order-list-prototype.html` |
| 客户订单详情 | `pages/customer-order-detail-prototype.html` |
| 物流需求单列表 | `pages/logistics-demand-list-prototype.html` |
| 物流需求单详情 | `pages/logistics-demand-detail-prototype.html` |

兼容入口文件（`pages/customer-demand-list.html` 等）会保留查询参数并跳转到对应的原始页面。

## 样式与按钮一致性

- `assets/app.css`、`assets/component-system.css`、`assets/design-system.css`、`assets/customer-demand.css`、`assets/customer-workbench.css`、`assets/logistics-demand-*.css` 均原样复制自 `3.0页面优化`。
- 业务页面 HTML、按钮 DOM、状态标签、表格、查询区、分页和弹窗均使用 3.0 原始实现。
- INDEX 仅调整菜单与 iframe 映射，沿用原始 `app.css` 和 `app.js` 的导航、折叠与加载逻辑。
- 所有依赖均位于本目录，不引用源目录。

## 运行

可直接双击 `index.html`，或使用任意静态 Web 服务。iframe 页面建议通过 HTTP 打开以获得完整交互。

```powershell
npx serve .
```

## 目录

```text
.
├─ index.html
├─ pages/
│  ├─ customer-demand-list-prototype.html
│  ├─ customer-demand-detail-v3-prototype.html
│  ├─ customer-order-list-prototype.html
│  ├─ customer-order-detail-prototype.html
│  ├─ logistics-demand-list-prototype.html
│  ├─ logistics-demand-detail-prototype.html
│  └─ *.html                   # 兼容跳转入口
├─ assets/                     # 3.0 原始样式、脚本、字体与图标资源
├─ DESIGN.md                   # 3.0 原始设计规范
└─ PRODUCT.md
```


