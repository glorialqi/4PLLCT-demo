(function () {
  'use strict';

  const groups = {
    'demand-list': {
      title: '租船订舱单列表',
      hideUnavailable: true,
      actions: { 'demand-dispatch': '下发' }
    },
    demand: {
      title: '租船订舱单',
      hideUnavailable: true,
      actions: {
        'demand-withdraw-dispatch': '撤销下发',
        'demand-version': '版本维护',
        'demand-withdraw-version': '撤销版本维护',
        'demand-stop-plans': '停止接收方案',
        'demand-resume-plans': '恢复接收方案',
        'demand-complete': '完结'
      }
    },
    order: {
      title: '客户订单',
      actions: {
        'order-sign': '合同双签',
        'order-ssp-dispatch': 'SSP 下发任务',
        'order-ssp-cancel': 'SSP 取消下发任务',
        'order-ssp-pause': 'SSP 暂停任务',
        'order-ssp-resume': 'SSP 恢复任务',
        'order-approve': '审批通过',
        'order-reject': '审批驳回',
        'crm-approve': 'CRM 合同审批通过'
      }
    },
    'internal-demand': {
      title: '租船订舱单',
      hideOutsideContext: true,
      actions: { 'demand-sync-service-plan': '同步生成服务要求方案' }
    }
  };
  const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
  const sameOrigin = (event) => event.origin === (targetOrigin === '*' ? 'null' : targetOrigin);

  function createMenu(panel, groupKeys, onAction, emptyText = '请先打开对应单据的详情页') {
    const intro = document.createElement('p');
    intro.className = 'external-actions-context';
    intro.setAttribute('aria-live', 'polite');
    panel.append(intro);
    const buttons = new Map();
    const sections = new Map();
    groupKeys.forEach((groupKey) => {
      const group = groups[groupKey];
      const section = document.createElement('div');
      section.className = 'external-actions-group';
      section.setAttribute('role', 'group');
      section.setAttribute('aria-label', group.title);
      sections.set(groupKey, section);
      const heading = document.createElement('p');
      heading.className = 'external-actions-group-title';
      heading.textContent = group.title;
      section.append(heading);
      Object.entries(group.actions).forEach(([key, name]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'external-actions-item';
        button.textContent = name;
        button.disabled = true;
        button.addEventListener('click', () => onAction(key));
        buttons.set(key, { button, groupKey });
        section.append(button);
      });
      panel.append(section);
    });
    return (context) => {
      const group = context && groups[context.group];
      intro.textContent = context?.hint || (group
        ? [context.no, context.status].filter(Boolean).join(' · ')
        : emptyText);
      buttons.forEach(({ button, groupKey }, key) => {
        const belongsToDocument = group && Object.hasOwn(group.actions, key);
        const config = groups[groupKey];
        button.disabled = !belongsToDocument || !context.available.includes(key);
        button.hidden = Boolean((config.hideUnavailable && button.disabled) || (config.hideOutsideContext && !belongsToDocument));
        button.title = button.disabled
          ? (context?.hint || (belongsToDocument ? '当前单据状态下不可执行' : emptyText))
          : '';
      });
      sections.forEach((section, groupKey) => {
        const config = groups[groupKey];
        if (config.hideUnavailable || config.hideOutsideContext) section.hidden = !section.querySelector('button:not([hidden])');
      });
    };
  }

  function register({ group, actions, getDocument, toolbar, buttonClass, channel = 'external', label = '外部动作', emptyText }) {
    const read = () => ({
      group,
      ...getDocument(),
      available: Object.keys(actions).filter((key) => actions[key].enabled())
    });
    const run = (key) => {
      if (Object.hasOwn(actions, key) && actions[key].enabled()) actions[key].run();
    };

    if (window.parent !== window) {
      const documentId = Date.now() + ':' + Math.random();
      window.addEventListener('message', (event) => {
        if (event.source !== window.parent || !sameOrigin(event) || !event.data) return;
        if (event.data.type === 'ct-' + channel + '-actions-request') {
          window.parent.postMessage({
            type: 'ct-' + channel + '-actions-state',
            requestId: event.data.requestId,
            documentId,
            context: read()
          }, targetOrigin);
        } else if (event.data.type === 'ct-' + channel + '-action-run' && event.data.documentId === documentId
          && (channel === 'external' || event.data.documentNo === read().no)) {
          run(event.data.key);
        }
      });
      if (channel === 'internal') {
        document.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) {
            window.parent.postMessage({ type: 'ct-internal-actions-dismiss' }, targetOrigin);
          }
        });
      }
      return;
    }

    if (!toolbar) return;
    const details = document.createElement('details');
    details.className = 'external-actions-local';
    const toggle = document.createElement('summary');
    toggle.className = buttonClass;
    toggle.textContent = label;
    const panel = document.createElement('div');
    panel.className = 'external-actions-panel';
    details.append(toggle, panel);
    toolbar.append(details);
    const render = createMenu(panel, [group], (key) => {
      details.open = false;
      toggle.focus();
      run(key);
    }, emptyText);
    details.addEventListener('toggle', () => {
      if (details.open) render(read());
    });
    if (channel === 'internal') {
      document.addEventListener('change', () => {
        if (details.open) render(read());
      });
    }
    details.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !details.open) return;
      details.open = false;
      toggle.focus();
    });
    document.addEventListener('click', (event) => {
      if (!details.contains(event.target)) details.open = false;
    });
  }

  window.ExternalActions = { groups, targetOrigin, sameOrigin, createMenu, register };
})();
