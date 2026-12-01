# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product

昌富利件杂场景 4PL 控制塔单据流转 HTML 原型。

## Users

- 4PL 控制塔业务运营：接收股份控制塔下发的服务要求，判断是否承接，并将服务要求转成客户需求单、客户订单和物流需求单。
- 4PL 调度/履约人员：查看件杂货商品、港口/航线、服务范围、供应商安排和执行节点。
- 业务管理者：通过单据链路和状态总览定位待接收、待确认、待安排和异常单据。

## Core Workflow

1. 股份控制塔下发服务要求，携带来源单号、客户、服务范围、货物及运输要求。
2. 4PL 控制塔接收服务要求，形成客户需求单；业务人员核对需求并确认承接。
3. 客户需求单生成客户订单，承接客户确认、合同/商务信息和履约要求。
4. 客户订单拆解生成物流需求单，明确航线、供应商、船期、费用及操作要求。
5. 物流需求单进入安排与执行跟踪，状态和关键节点回写至客户订单、客户需求单和股份控制塔。

## Current Prototype Data

- 页面视觉、组件、按钮和交互基线：直接复用 `3.0页面优化` 原始实现。
- 客户需求单列表与详情已按用户提供的销售合同图片更新；其余页面继续保留 3.0 演示数据。
- 后续如替换为昌富利业务数据，只调整数据字段，不修改现有组件、DOM 结构与按钮规范。

## Required Pages

- `index.html`：流程总览与原型导航
- `pages/customer-demand-list.html`：客户需求单列表
- `pages/customer-demand-detail.html`：客户需求单详情
- `pages/customer-order-list.html`：客户订单列表
- `pages/customer-order-detail.html`：客户订单详情
- `pages/logistics-demand-list.html`：物流需求单列表
- `pages/logistics-demand-detail.html`：物流需求单详情

## Constraints

- 纯静态 HTML/CSS/JavaScript，可在 `file://` 或任意静态 Web 服务下运行。
- 不依赖源目录 `D:\codex\3.0页面优化` 中的任何文件。
- 中文业务界面，桌面优先，兼容 1024px 以上宽度并支持窄屏横向表格浏览。
- 所有主单据使用可追踪单号、状态、时间、来源和关联单据。
- 交互仅用于原型演示，不连接真实后端。

## Success

- 用户能从 INDEX 在数秒内理解股份控制塔到 4PL 的下发链路及三类单据关系。
- 列表可筛选、切换状态并进入对应详情。
- 三类详情之间可互相跳转，关键字段使用同一主案例数据。
- 页面在 1440、1280、1024 宽度下无页面级横向溢出。

## Stack

纯静态 HTML + CSS + JavaScript。由用户明确要求 HTML 原型；采用共享 `assets/data.js`、`assets/app.js` 和 `assets/app.css`，页面可直接打开。

## Assumptions

- 当前会话没有结构化提问入口，以下内容依据用户明确需求和源页面证据推断，并作为原型演示假设：4PL 当前用户为业务运营角色；主要操作链路为主案例的完整正向流程；价格、供应商、船期和联系人均为演示数据。
- 未提供企业 Logo，使用文字品牌和自绘 SVG 图标。



