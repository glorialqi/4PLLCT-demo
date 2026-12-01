/* 合同信息字段组合联动：独立于订单数据水合，新建页与详情页均生效。
   规则：
   1. 系统自动生成 + 线下签约 → 基础信息 + 签约日期
   2. 系统自动生成 + E建签签约 → 基础信息 + 我司签约公司/印章/授权人/盖章关键字
   3. 手动上传 + 线下签约 → 基础信息 + 正本回收 + 合同正本附件 + 签约日期
   4. 手动上传 + E建签签约 → 基础信息 + 合同附件 + 我司签约公司/印章/授权人/盖章关键字
   是否生成CRM合同=否 → 只保留「是否生成CRM合同」字段 */
(function () {
  'use strict';

  const section = document.getElementById('contractSection');
  if (!section) return;

  const SIGN_METHOD_LABEL = { elb: 'E建签签约', offline: '线下签约', no_sign: '无需签署' };
  const setting = (key) => section.querySelector('[data-contract-setting="' + key + '"]');
  const settingValue = (key, fallback) => {
    const node = setting(key);
    return node && node.value ? node.value : fallback;
  };
  const whenNodes = Array.from(section.querySelectorAll('[data-contract-when]'));
  const creationMethod = document.querySelector('select[aria-label="订单创建方式"]');
  const requiredFields = Array.from(section.querySelectorAll('label .required'), (marker) => ({
    marker,
    control: marker.closest('label').control
  }));
  const uploadBlock = section.querySelector('[data-contract-when="upload"]');
  const uploadLabel = uploadBlock.querySelector('label');
  const uploadButton = uploadBlock.querySelector('.contract-upload-btn');
  const contractRef = () => (window.OrderDetailPage && window.OrderDetailPage.contract) || null;

  const initValue = (key, value) => {
    const node = setting(key);
    if (node && value) node.value = value;
  };

  const initialContract = contractRef() || {};
  const initialMethodKey = Object.keys(SIGN_METHOD_LABEL).find((key) => SIGN_METHOD_LABEL[key] === initialContract.signMethod) || 'elb';
  const savedFields = window.__versionMaintenanceSnapshot?.fields || window.__restoredOrderDraft?.fields;
  const initialTemplateSource = savedFields?.['合同范本来源'] ?? initialContract.templateSource ?? initialContract.templateType;
  initValue('createContract', initialContract.createContract || 'y');
  initValue('templateSource', ['客户', '非我司范本', 'other_template'].includes(initialTemplateSource) ? '客户' : '我司');
  initValue('signMethod', initialMethodKey);
  initValue('bodyType', initialContract.bodyType || 'system_auto_generate');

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
    uploadLabel.textContent = attachmentName + '上传';
    uploadButton.dataset.toast = attachmentName + '选择未接入';
    whenNodes.forEach((node) => {
      const rule = CONTRACT_RULES[node.dataset.contractWhen];
      if (rule) node.hidden = !rule(state);
    });
    const demandOrder = creationMethod?.value === '客户需求单';
    requiredFields.forEach(({ marker, control }) => {
      const required = demandOrder && !control.closest('[data-contract-when][hidden]');
      control.required = required;
      marker.hidden = !required;
      if (!required && control.getAttribute('aria-invalid') === 'true') window.UIState?.clearFieldState(control);
    });
    const contract = contractRef();
    if (contract) {
      contract.signMethod = SIGN_METHOD_LABEL[state.method];
      contract.bodyType = state.body;
      contract.templateSource = settingValue('templateSource', '我司');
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
})();
