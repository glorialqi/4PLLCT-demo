(function () {
  "use strict";

  const pages = {
    "service-requirement-plans": {
      domain: "股份控制塔",
      title: "服务要求方案",
      description: "查看 4PL 客户需求方案的回传结果",
      file: "pages/service-requirement-plan-prototype.html"
    },
    "customer-demand-list": {
      domain: "4PL控制塔",
      title: "租船订舱单列表",
      description: "接收股份控制塔订舱单并跟踪方案生成进度",
      file: "pages/customer-demand-list-prototype.html"
    },
    "customer-demand-detail": {
      domain: "4PL控制塔",
      title: "租船订舱单详情",
      description: "核对股份订舱要求，查看客户需求方案及关联订单",
      file: "pages/customer-demand-detail-v3-prototype.html?no=XQ202610280031"
    },
    "customer-order-list": {
      domain: "4PL控制塔",
      title: "客户订单列表",
      description: "客户订单查询、客户委托单号与物流安排入口",
      file: "pages/customer-order-list-prototype.html"
    },
    "customer-order-tracking": {
      domain: "4PL控制塔",
      title: "客户订单跟踪台账",
      description: "跟踪客户订单生效版本、履约、安排及合同状态",
      file: "pages/customer-order-list-prototype.html?view=tracking"
    },
    "customer-order-detail": {
      domain: "4PL控制塔",
      title: "客户订单详情",
      description: "客户订单确认、履约要求与物流需求生成",
      file: "pages/customer-order-detail-prototype.html?no=CO-20260904-BREAKBULK&from=customer-order-list"
    },
    "logistics-demand-list": {
      domain: "4PL控制塔",
      title: "物流需求单列表",
      description: "物流需求查询、状态与列表管理",
      file: "pages/logistics-demand-list-prototype.html"
    },
    "logistics-demand-detail": {
      domain: "4PL控制塔",
      title: "物流需求单详情",
      description: "船期、供应商、费用与操作节点管理",
      file: "pages/logistics-demand-detail-prototype.html?no=FLR202610200038"
    }
  };

  const defaultPage = "customer-demand-list";
  const navItems = Array.from(document.querySelectorAll("[data-page]"));
  const frames = Array.from(document.querySelectorAll(".page-frame[data-page]"));
  const demandDetailFrame = frames.find((frame) => frame.dataset.page === "customer-demand-detail");
  const pageDomain = document.getElementById("pageDomain");
  const pageTitle = document.getElementById("pageTitle");
  const logisticsListBreadcrumb = document.getElementById("logisticsListBreadcrumb");
  const pageDescription = document.getElementById("pageDescription");
  const openStandalone = document.getElementById("openStandalone");
  const refreshPage = document.getElementById("refreshPage");
  const loadingLayer = document.getElementById("loadingLayer");
  const externalActions = window.ExternalActions;
  const actionMenus = [];
  const appShell = document.querySelector(".app-shell");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebarStorageKey = "ct-sidebar-collapsed";
  const loadedPages = new Set();
  let activePage = null;
  let loadingTimer = null;

  function pageFromHash() {
    const key = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    return pages[key] ? key : defaultPage;
  }

  function showLoading() {
    clearTimeout(loadingTimer);
    loadingLayer.classList.remove("is-hidden");
    loadingTimer = window.setTimeout(hideLoading, 12000);
  }

  function hideLoading() {
    clearTimeout(loadingTimer);
    loadingLayer.classList.add("is-hidden");
  }


  function activeFrame() {
    return frames.find((frame) => frame.dataset.page === activePage);
  }

  function demandDraftUrl() {
    if (!demandDetailFrame) return null;
    const url = new URL(demandDetailFrame.src);
    return url.searchParams.get("mode") === "new" ? url : null;
  }

  function loadDemandDraft(no) {
    if (!demandDetailFrame || demandDraftUrl()?.searchParams.get("no") === no) return;
    const url = new URL(pages["customer-demand-detail"].file, window.location.href);
    url.search = new URLSearchParams({
      no, from: "customer-demand-list-prototype.html", mode: "new", status: "created", embed: "1"
    });
    loadedPages.delete("customer-demand-detail");
    demandDetailFrame.src = url.href;
  }

  function loadDemandDetail(url) {
    if (demandDetailFrame.src === url.href) return;
    loadedPages.delete("customer-demand-detail");
    demandDetailFrame.src = url.href;
  }

  function requestActionMenus() {
    actionMenus.forEach((menu) => menu.request());
  }

  function setSidebarCollapsed(collapsed, persist) {
    if (!appShell || !sidebarToggle) return;
    appShell.classList.toggle("sidebar-collapsed", collapsed);
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    const label = collapsed ? "展开左侧菜单" : "收起左侧菜单";
    sidebarToggle.setAttribute("aria-label", label);
    sidebarToggle.title = label;
    if (!persist) return;
    try {
      window.localStorage.setItem(sidebarStorageKey, collapsed ? "1" : "0");
    } catch (error) {
      // Ignore storage restrictions in local prototype environments.
    }
  }

  function restoreSidebarState() {
    if (!appShell || !sidebarToggle) return;
    let collapsed = false;
    try {
      collapsed = window.localStorage.getItem(sidebarStorageKey) === "1";
    } catch (error) {
      collapsed = false;
    }
    setSidebarCollapsed(collapsed, false);
    sidebarToggle.addEventListener("click", () => {
      setSidebarCollapsed(!appShell.classList.contains("sidebar-collapsed"), true);
    });
  }

  function activatePage(key, updateHash, logisticsUrl) {
    if (!pages[key]) key = defaultPage;
    const previousPage = activePage;

    navItems.forEach((item) => {
      const active = item.dataset.page === key;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });

    frames.forEach((frame) => {
      const active = frame.dataset.page === key;
      frame.classList.toggle("active", active);
      frame.setAttribute("aria-hidden", active ? "false" : "true");
    });

    const config = pages[key];
    if (pageDomain) pageDomain.textContent = config.domain || "物流控制塔";
    pageTitle.textContent = config.title;
    pageDescription.textContent = config.description;
    openStandalone.href = config.file;
    if (key === "customer-demand-detail") {
      const url = new URL(demandDetailFrame.src);
      url.searchParams.delete("embed");
      openStandalone.href = url.href;
    }
    const logisticsDraftOpen = Boolean(logisticsUrl && logisticsUrl.searchParams.get("mode") === "create");
    pageTitle.hidden = logisticsDraftOpen;
    logisticsListBreadcrumb.hidden = !logisticsDraftOpen;
    if (logisticsDraftOpen) {
      const standalone = new URL(logisticsUrl);
      standalone.searchParams.delete("embed");
      openStandalone.href = standalone.href;
    }
    document.title = config.title + " · " + (config.domain || "物流控制塔");
    activePage = key;

    if (key === "logistics-demand-list") {
      const frame = frames.find((item) => item.dataset.page === key);
      const url = logisticsUrl || new URL(config.file + "?embed=1", window.location.href);
      if (frame && (logisticsUrl ? frame.src !== url.href : new URL(frame.src).pathname !== url.pathname)) {
        loadedPages.delete(key);
        frame.src = url.href;
      }
    }

    const returningToDemandList = key === "customer-demand-list" && previousPage === "customer-demand-detail";
    if ((key === "customer-order-list" || key === "customer-order-tracking" || key === "customer-demand-list" || key === "logistics-demand" || key === "logistics-demand-bill-fee" || key === "logistics-demand-multiroute-list") && previousPage && previousPage !== key && !returningToDemandList) {
      const frame = frames.find((item) => item.dataset.page === key);
      if (frame) {
        loadedPages.delete(key);
        showLoading();
        const url = new URL(config.file, window.location.href);
        url.searchParams.set("embed", "1");
        url.searchParams.set("reset", Date.now());
        frame.src = url.href;
      }
    }

    if (!loadedPages.has(key)) showLoading();
    else hideLoading();
    requestActionMenus();

    if (updateHash && window.location.hash !== "#" + key) {
      const demandDetailUrl = key === "customer-demand-detail" ? demandDetailFrame.src : null;
      window.history.pushState(demandDetailUrl ? { demandDetailUrl } : null, "", "#" + key);
    }
  }

  function activatePageFromHistory() {
    const key = pageFromHash();
    if (key === "customer-demand-detail") {
      const url = window.history.state?.demandDetailUrl;
      const no = window.history.state?.demandDraftNo;
      if (url) loadDemandDetail(new URL(url));
      else if (no) loadDemandDraft(no);
    }
    activatePage(key, false);
  }

  navItems.forEach((item) => {
    item.addEventListener("click", (event) => {
      event.preventDefault();
      activatePage(item.dataset.page, true);
    });
  });

  logisticsListBreadcrumb.addEventListener("click", (event) => {
    event.preventDefault();
    activatePage("logistics-demand-list", true);
  });


  frames.forEach((frame) => {
    frame.addEventListener("load", () => {
      loadedPages.add(frame.dataset.page);
      if (frame.dataset.page === activePage) {
        hideLoading();
        requestActionMenus();
      }
    });
    frame.addEventListener("error", () => {
      if (frame.dataset.page === activePage) hideLoading();
    });
  });

  refreshPage.addEventListener("click", () => {
    const frame = frames.find((item) => item.dataset.page === activePage);
    if (!frame) return;
    showLoading();
    if (activePage === "logistics-demand-list" || activePage === "customer-demand-detail") {
      const url = new URL(frame.src);
      url.searchParams.set("refresh", Date.now());
      frame.src = url.href;
    } else {
      const url = new URL(pages[activePage].file, window.location.href);
    url.searchParams.set("embed", "1");
    url.searchParams.set("refresh", Date.now());
    frame.src = url.href;
    }
  });

  function bindActionMenu(channel, groupKeys, emptyText) {
    const toggle = document.getElementById(channel + "ActionsToggle");
    const panel = document.getElementById(channel + "ActionsPanel");
    let requestId = 0;
    let response;

    const render = externalActions.createMenu(panel, groupKeys, (key) => {
      const frame = activeFrame();
      if (!frame || !response) return;
      const { documentId, context } = response;
      setOpen(false);
      frame.contentWindow.focus();
      frame.contentWindow.postMessage({
        type: "ct-" + channel + "-action-run",
        documentId,
        documentNo: context.no,
        key
      }, externalActions.targetOrigin);
    }, emptyText);

    function request() {
      if (panel.hidden) return;
      response = undefined;
      render(null);
      activeFrame()?.contentWindow.postMessage({
        type: "ct-" + channel + "-actions-request",
        requestId: ++requestId
      }, externalActions.targetOrigin);
    }

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) request();
    }

    toggle.addEventListener("click", () => setOpen(panel.hidden));
    document.addEventListener("click", (event) => {
      if (!toggle.contains(event.target) && !panel.contains(event.target)) setOpen(false);
    });
    function dismiss() {
      setOpen(false);
      toggle.focus();
    }
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) dismiss();
    });
    window.addEventListener("message", (event) => {
      if (panel.hidden || event.source !== activeFrame()?.contentWindow || !externalActions.sameOrigin(event)) return;
      if (channel === "internal" && event.data?.type === "ct-internal-actions-dismiss") {
        dismiss();
        return;
      }
      if (event.data?.type === "ct-" + channel + "-actions-changed") request();
      if (event.data?.type !== "ct-" + channel + "-actions-state" || event.data.requestId !== requestId
        || !Array.isArray(event.data.context?.available)) return;
      response = event.data;
      render(response.context);
    });
    actionMenus.push({ request });
  }

  if (externalActions) {
    bindActionMenu("external", ["demand-list", "demand", "order"]);
    bindActionMenu("internal", ["internal-demand"], "请打开租船订舱单详情");
  }

  window.addEventListener("hashchange", activatePageFromHistory);
  window.addEventListener("popstate", activatePageFromHistory);
  window.addEventListener("message", (event) => {
    if (!event.data) return;
    const sameDemandOrigin = event.origin === window.location.origin
      || (window.location.protocol === "file:" && (event.origin === "null" || event.origin === "file://"));
    if (event.data.type === "ct-open-demand-draft" && activePage === "customer-demand-list"
      && event.source === activeFrame()?.contentWindow && sameDemandOrigin
      && demandDetailFrame && typeof event.data.no === "string") {
      loadDemandDraft(event.data.no);
      activatePage("customer-demand-detail", true);
      event.ports[0]?.postMessage(true);
      return;
    }
    if (event.data.type === "ct-open-demand-detail" && activePage === "customer-demand-list"
      && event.source === activeFrame()?.contentWindow && sameDemandOrigin && typeof event.data.url === "string") {
      const url = new URL(event.data.url, window.location.href);
      const detailPage = new URL(pages["customer-demand-detail"].file, window.location.href);
      if (url.origin !== detailPage.origin || url.pathname !== detailPage.pathname) return;
      loadDemandDetail(url);
      activatePage("customer-demand-detail", true);
      event.ports[0]?.postMessage(true);
      return;
    }
    if (event.data.type === "ct-return-from-demand-detail" && activePage === "customer-demand-detail"
      && event.source === demandDetailFrame.contentWindow && sameDemandOrigin) {
      activatePage("customer-demand-list", true);
      event.ports[0]?.postMessage(true);
      if (event.data.withdrawn) {
        const url = new URL(pages["customer-demand-detail"].file, window.location.href);
        url.searchParams.set("embed", "1");
        loadDemandDetail(url);
      }
      return;
    }
    if (event.data.type === "ct-return-from-demand-draft" && activePage === "customer-demand-detail"
      && event.source === demandDetailFrame?.contentWindow && sameDemandOrigin && demandDraftUrl()) {
      activatePage("customer-demand-list", true);
      return;
    }
    if (event.data.type === "ct-page-ready") {
      loadedPages.add(event.data.page);
      if (event.data.page === activePage) hideLoading();
      return;
    }
    if (event.data.type === "ct-sync-navigation" && pages[event.data.page]) {
      if (event.data.page === "logistics-demand-list") {
        if (!frames.some((frame) => frame.contentWindow === event.source)) return;
        const url = new URL(event.data.url, window.location.href);
        const allowedPages = [pages["logistics-demand-list"], pages["logistics-demand-detail"]].map(({ file }) => new URL(file, window.location.href));
        if (!allowedPages.some((allowed) => allowed.origin === url.origin && allowed.pathname === url.pathname)) return;
        activatePage(event.data.page, true, url);
        return;
      }
      pageTitle.hidden = false;
      logisticsListBreadcrumb.hidden = true;
      const config = pages[event.data.page];
      const targetFrame = frames.find((frame) => frame.dataset.page === event.data.page);
      const detailAlreadyLoaded = targetFrame && event.data.url && targetFrame.src === event.data.url;
      if (targetFrame && event.data.url && !detailAlreadyLoaded) {
        activatePage(event.data.page, false);
        targetFrame.src = event.data.url;
      } else if (targetFrame && targetFrame.dataset.page === event.data.page) {
        frames.forEach((frame) => {
          const active = frame === targetFrame;
          frame.classList.toggle("active", active);
          frame.setAttribute("aria-hidden", active ? "false" : "true");
        });
        activePage = event.data.page;
        requestActionMenus();
      }
      navItems.forEach((item) => {
        const active = item.dataset.page === event.data.page;
        item.classList.toggle("active", active);
        if (active) item.setAttribute("aria-current", "page");
        else item.removeAttribute("aria-current");
      });
      if (pageDomain) pageDomain.textContent = config.domain || "4PL控制塔";
      pageTitle.textContent = config.title;
      pageDescription.textContent = config.description;
      document.title = config.title + " · " + (config.domain || "4PL控制塔");
    }
  });
  restoreSidebarState();
  activatePageFromHistory();
})();






