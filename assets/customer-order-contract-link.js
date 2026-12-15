/* 合同信息字段组合联动：独立于订单数据水合，新建页与详情页均生效。
   规则：
   1. 系统自动生成 + 线下签约 → 基础信息 + 签约日期
   2. 系统自动生成 + E建签签约 → 基础信息 + 我司签约公司/印章/授权人/盖章关键字
   3. 手动上传 + 线下签约 → 基础信息 + 正本回收 + 合同正本附件 + 签约日期
   4. 手动上传 + E建签签约 → 基础信息 + 合同附件 + 我司签约公司/印章/授权人/盖章关键字
   是否生成CRM合同=否 → 只保留「是否生成CRM合同」字段 */
(function () {
  'use strict';

  const section = document.getElementById('contractSettingsSection');
  if (!section) return;

  const settingControls = Array.from(section.querySelectorAll('[data-contract-setting]'));
  const contractControls = [...settingControls, ...section.querySelectorAll('input[data-contract-field]')];
  const setting = (key) => section.querySelector('[data-contract-setting="' + key + '"]');
  const settingValue = (key, fallback) => {
    const node = setting(key);
    return node && node.value ? node.value : fallback;
  };
  const whenNodes = Array.from(section.querySelectorAll('[data-contract-when]'));
  const creationMethod = document.querySelector('select[aria-label="订单创建类型"]');
  const requiredFields = Array.from(section.querySelectorAll('label .required'), (marker) => ({
    marker,
    control: marker.closest('label').control
  }));
  const uploadBlock = section.querySelector('[data-contract-when="upload"]');
  const uploadLabel = uploadBlock.querySelector('label');
  const uploadButton = uploadBlock.querySelector('.contract-upload-btn');
  const uploadName = uploadBlock.querySelector('.contract-upload-name');
  const uploadHint = uploadBlock.querySelector('.contract-upload-hint');
  const contractRef = () => (window.OrderDetailPage && window.OrderDetailPage.contract) || null;
  const orderDetail = document.documentElement.classList.contains('detail-mode') && !window.BookingPlanForm;
  if (orderDetail) {
    const source = window.OrderDetailPage?.record.versionSourceType;
    section.hidden = !source || source === '手动创建';
    contractControls.forEach((control) => {
      if (control.tagName === 'SELECT') control.disabled = true;
      else control.readOnly = true;
    });
    uploadButton.hidden = true;
    uploadHint.hidden = true;
  }

  const initialContract = contractRef() || {};
  const savedFields = window.__restoredOrderDraft?.fields || {};
  const recordFields = window.OrderDetailPage?.record.formFields || {};
  settingControls.forEach((control) => {
    const key = control.dataset.contractSetting;
    const label = control.getAttribute('aria-label');
    const value = savedFields[label] ?? initialContract[key] ?? recordFields[label];
    if (value == null) {
      if (key === 'signMethod') control.value = 'elb';
      return;
    }
    if (control.tagName === 'SELECT') {
      const option = Array.from(control.options).find((item) => item.value === value || item.textContent.trim() === value);
      if (option) control.value = option.value;
    } else {
      control.value = value;
    }
  });

  function readContractSettings() {
    return Object.fromEntries(contractControls.map((control) => {
      const key = control.dataset.contractSetting || control.dataset.contractField;
      return [key, key === 'signMethod' ? control.selectedOptions[0]?.textContent.trim() : control.value];
    }));
  }

  function readContractState() {
    return {
      create: settingValue('createContract', 'y'),
      body: settingValue('bodyType', 'system_auto_generate'),
      method: settingValue('signMethod', 'elb'),
      reclaim: settingValue('reclaim', 'y'),
      jurisdiction: settingValue('jurisdiction', '法院')
    };
  }

  const CONTRACT_RULES = {
    create: (s) => s.create === 'y',
    court: (s) => s.create === 'y' && (s.jurisdiction === '法院' || s.jurisdiction === '商事仲裁'),
    signDateTop: (s) => s.manualOffline && s.reclaim === 'y',
    manualOffline: (s) => s.manualOffline,
    upload: (s) => s.create === 'y' && s.body === 'manual_upload',
    elb: (s) => s.create === 'y' && s.method === 'elb'
  };

  function applyContractRules() {
    const state = readContractState();
    state.manualOffline = state.create === 'y' && state.body === 'manual_upload' && state.method === 'offline';
    const attachmentName = state.method === 'elb' ? '合同附件' : '合同正本附件';
    uploadLabel.textContent = orderDetail ? attachmentName : attachmentName + '上传';
    if (orderDetail) {
      const agreement = contractRef();
      const files = (agreement?.attachments || []).map((file) => file?.name).filter(Boolean);
      uploadName.textContent = files.join('、') || (agreement?.originalAttached ? '已归档' : '暂无附件');
      uploadName.classList.toggle('has-file', files.length > 0);
    }
    uploadButton.dataset.toast = attachmentName + '选择未接入';
    whenNodes.forEach((node) => {
      const rule = CONTRACT_RULES[node.dataset.contractWhen];
      if (rule) node.hidden = !rule(state);
    });
    const demandOrder = document.documentElement.classList.contains('create-mode') && creationMethod?.value === '客户需求单';
    requiredFields.forEach(({ marker, control }) => {
      const required = demandOrder && !control.closest('[data-contract-when][hidden]');
      control.required = required;
      marker.hidden = !required;
      if (!required && control.getAttribute('aria-invalid') === 'true') window.UIState?.clearFieldState(control);
    });
  }

  function renderContractSettings(host) {
    host.replaceChildren();
    const agreement = contractRef() || {};
    const state = readContractState();
    state.create = agreement.createContract || state.create;
    state.body = agreement.bodyType || state.body;
    state.method = Array.from(setting('signMethod').options)
      .find((option) => option.textContent.trim() === agreement.signMethod)?.value || state.method;
    state.reclaim = agreement.reclaim || state.reclaim;
    state.jurisdiction = agreement.jurisdiction || state.jurisdiction;
    state.manualOffline = state.create === 'y' && state.body === 'manual_upload' && state.method === 'offline';
    const visible = (element) => {
      for (let node = element; node && node !== section; node = node.parentElement) {
        const rule = CONTRACT_RULES[node.dataset.contractWhen];
        if (rule && !rule(state)) return false;
      }
      return true;
    };
    section.querySelectorAll('.contract-subblock:not([data-contract-when="upload"])').forEach((block) => {
      if (!visible(block)) return;
      const group = document.createElement('section');
      group.className = 'contract-information-section';
      const title = block.querySelector('.contract-subblock-head');
      if (title && visible(title)) {
        const heading = document.createElement('h3');
        heading.textContent = title.textContent;
        group.append(heading);
      }
      const fields = document.createElement('dl');
      fields.className = 'contract-information-grid';
      block.querySelectorAll('input[aria-label], select[aria-label]').forEach((control) => {
        if (!visible(control)) return;
        const field = document.createElement('div');
        const label = document.createElement('dt');
        const value = document.createElement('dd');
        const key = control.dataset.contractSetting || control.dataset.contractField;
        const savedValue = agreement[key];
        const option = Array.from(control.options || []).find((item) => item.value === savedValue || item.textContent.trim() === savedValue);
        label.textContent = control.getAttribute('aria-label');
        value.textContent = (option?.textContent.trim() || (savedValue ?? control.selectedOptions?.[0]?.textContent.trim() ?? control.value)) || '—';
        field.append(label, value);
        fields.append(field);
      });
      group.append(fields);
      host.append(group);
    });
    if (state.create === 'y' && agreement.principalName && Object.hasOwn(agreement, 'approvals')) {
      const group = document.createElement('section');
      group.className = 'contract-information-section';
      const heading = document.createElement('h3');
      heading.textContent = '我方联系信息';
      const fields = document.createElement('dl');
      fields.className = 'contract-information-grid';
      [
        ['我方联系人', agreement.principalName], ['我方联系方式', agreement.principalPhone],
        ['我方邮寄地址', agreement.principalAddress], ['我方邮箱', agreement.principalEmail]
      ].forEach(([label, value]) => {
        const field = document.createElement('div');
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = label;
        description.textContent = value || '—';
        field.append(term, description);
        fields.append(field);
      });
      group.append(heading, fields);
      host.append(group);
    }
  }

  creationMethod?.addEventListener('change', applyContractRules);
  section.addEventListener('change', (event) => {
    if (!event.target.closest('[data-contract-setting]')) return;
    applyContractRules();
    // 签约方式变化会影响签署类按钮（发起签署/撤销签署/正本回收）
    if (event.target.matches('[data-contract-setting="signMethod"]')) window.syncOrderDocumentActions?.();
  });

  applyContractRules();
  window.syncContractFieldRules = applyContractRules;
  window.readOrderContractSettings = readContractSettings;
  window.renderOrderContractSettings = renderContractSettings;
})();
