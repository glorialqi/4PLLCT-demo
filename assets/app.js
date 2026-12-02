(function () {
  "use strict";

  const pages = {
    "customer-demand-list": {
      domain: "4PL控制塔",
      title: "租船订舱单列表",
      description: "接收股份控制塔服务要求并跟踪客户订单生成进度",
      file: "pages/customer-demand-list-prototype.html"
    },
    "customer-demand-detail": {
      domain: "4PL控制塔",
      title: "租船订舱单详情",
      description: "核对股份服务要求、货物行与来源附件",
      file: "pages/customer-demand-detail-v3-prototype.html?no=XQ202610280031"
    },
    "customer-order-list": {
      domain: "4PL控制塔",
      title: "客户订单列表",
      description: "客户订单查询、客户委托单号与物流安排入口",
      file: "pages/customer-order-list-prototype.html"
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
  const pageDomain = document.getElementById("pageDomain");
  const pageTitle = document.getElementById("pageTitle");
  const logisticsListBreadcrumb = document.getElementById("logisticsListBreadcrumb");
  const pageDescription = document.getElementById("pageDescription");
  const openStandalone = document.getElementById("openStandalone");
  const refreshPage = document.getElementById("refreshPage");
  const loadingLayer = document.getElementById("loadingLayer");
  const externalActionsToggle = document.getElementById("externalActionsToggle");
  const externalActionsPanel = document.getElementById("externalActionsPanel");
  const externalActions = window.ExternalActions;
  const appShell = document.querySelector(".app-shell");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebarStorageKey = "ct-sidebar-collapsed";
  const loadedPages = new Set();
  let activePage = null;
  let loadingTimer = null;
  let externalActionsRequestId = 0;
  let externalActionsDocumentId;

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

  function setExternalActionsOpen(open) {
    if (!externalActionsPanel) return;
    externalActionsPanel.hidden = !open;
    externalActionsToggle.setAttribute("aria-expanded", String(open));
    if (open) requestExternalActions();
  }

  function requestExternalActions() {
    if (!externalActionsPanel || externalActionsPanel.hidden) return;
    externalActionsDocumentId = undefined;
    renderExternalActions(null);
    activeFrame()?.contentWindow.postMessage({
      type: "ct-external-actions-request",
      requestId: ++externalActionsRequestId
    }, externalActions.targetOrigin);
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

    if ((key === "customer-order-list" || key === "customer-demand-list" || key === "logistics-demand" || key === "logistics-demand-bill-fee" || key === "logistics-demand-multiroute-list") && previousPage && previousPage !== key) {
      const frame = frames.find((item) => item.dataset.page === key);
      if (frame) {
        loadedPages.delete(key);
        showLoading();
        frame.src = pages[key].file + "?embed=1&reset=" + Date.now();
      }
    }

    if (!loadedPages.has(key)) showLoading();
    else hideLoading();
    requestExternalActions();

    if (updateHash && window.location.hash !== "#" + key) {
      window.history.pushState(null, "", "#" + key);
    }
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
        requestExternalActions();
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
    if (activePage === "logistics-demand-list") {
      const url = new URL(frame.src);
      url.searchParams.set("refresh", Date.now());
      frame.src = url.href;
    } else {
      frame.src = pages[activePage].file + "?embed=1&refresh=" + Date.now();
    }
  });

  let renderExternalActions;
  if (externalActions && externalActionsPanel) {
    renderExternalActions = externalActions.createMenu(externalActionsPanel, Object.keys(externalActions.groups), (key) => {
      const frame = activeFrame();
      if (!frame || !externalActionsDocumentId) return;
      setExternalActionsOpen(false);
      frame.contentWindow.focus();
      frame.contentWindow.postMessage({
        type: "ct-external-action-run",
        documentId: externalActionsDocumentId,
        key
      }, externalActions.targetOrigin);
    });
    externalActionsToggle.addEventListener("click", () => setExternalActionsOpen(externalActionsPanel.hidden));
    document.addEventListener("click", (event) => {
      if (!externalActionsToggle.contains(event.target) && !externalActionsPanel.contains(event.target)) setExternalActionsOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || externalActionsPanel.hidden) return;
      setExternalActionsOpen(false);
      externalActionsToggle.focus();
    });
  }

  window.addEventListener("hashchange", () => activatePage(pageFromHash(), false));
  window.addEventListener("popstate", () => activatePage(pageFromHash(), false));
  window.addEventListener("message", (event) => {
    if (!event.data) return;
    if (event.data.type === "ct-external-actions-state") {
      if (!renderExternalActions || externalActionsPanel.hidden || event.data.requestId !== externalActionsRequestId
        || event.source !== activeFrame()?.contentWindow || !externalActions.sameOrigin(event)
        || !Array.isArray(event.data.context?.available)) return;
      externalActionsDocumentId = event.data.documentId;
      renderExternalActions(event.data.context);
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
        requestExternalActions();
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
  activatePage(pageFromHash(), false);
})();






