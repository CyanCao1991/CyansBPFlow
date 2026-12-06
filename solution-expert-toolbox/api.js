/* ==========================================================================
   api.js — 异步服务桩（未来替换为真实接口）
   约定：函数签名 = 未来真实 API 的形状；内部返回 mock；带延迟以呈现加载态。
   ========================================================================== */
window.TB = window.TB || {};

(function () {
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* GET /api/demands?domain=&type=&status=&q=
     resp: { code:0, data: Demand[], total:number } */
  async function fetchDemands(filters = {}) {
    await delay(320);
    // TODO: replace with fetch('/api/demands?...')
    const data = TB.state.demands || [];
    return { code: 0, data, total: data.length, filters };
  }

  /* POST /api/demands
     req: { title, domain, type, priority, owner, asker, kpi, pain, impact, value, urgency, feasibility, q }
     resp: { code:0, data: Demand } */
  async function createDemand(payload) {
    await delay(520);
    // TODO: replace with fetch('/api/demands', { method:'POST', body: JSON.stringify(payload) })
    const maxNo = (TB.state.demands || []).reduce((m, d) => {
      const n = parseInt(String(d.id).replace(/\D/g, ''), 10) || 0;
      return Math.max(m, n);
    }, 2612);
    return { code: 0, data: Object.assign({ id: 'D-' + (maxNo + 1) }, payload) };
  }

  /* POST /api/model/draft  { domain }
     resp: { code:0, data: { blocks: Record<string,string> } } */
  async function generateModelDraft(domain) {
    await delay(900);
    // TODO: replace with a real LLM call; currently returns a canned draft.
    const base = TB.DB.model.defaults;
    const draft = Object.assign({}, base);
    if (domain && domain !== '计划管理') {
      draft.value = '围绕「' + domain + '」构建可度量、可运营的业务模式：以减少非增值环节为目标，把关键规则显性化，形成可持续迭代的数字化能力。';
      draft.activities = '现状流程梳理\n关键规则定义\n数据与系统支撑\n绩效与复盘';
      draft.resources = '业务专家\n流程与规则\n主数据\n系统与工具';
    }
    return { code: 0, data: { blocks: draft } };
  }

  /* POST /api/solutions/summary
     req: solution
     resp: { code:0, data: { html:string } } */
  async function generateSolutionSummary(solution) {
    await delay(1000);
    // TODO: replace with a real model / document service.
    const scenarios = (solution.scenarios || []).map((x) => '<li>' + esc(x) + '</li>').join('');
    const benefits = (solution.benefits || []).map((x) => '<li>' + esc(x) + '</li>').join('');
    const risks = (solution.risks || []).map((x) => '<li>' + esc(x) + '</li>').join('');
    const components = (solution.components || []).map((x) => '<li>' + esc(x) + '</li>').join('');
    return {
      code: 0,
      data: {
        html:
          '<div class="preview-block"><span class="stat-label">业务目标</span><p>' + esc(solution.goal) + '</p></div>' +
          '<div class="preview-block"><span class="stat-label">关键场景</span><ul class="bullet-list">' + scenarios + '</ul></div>' +
          '<div class="preview-block"><span class="stat-label">能力组件</span><ul class="bullet-list">' + components + '</ul></div>' +
          '<div class="preview-block"><span class="stat-label">预期收益</span><ul class="bullet-list">' + benefits + '</ul></div>' +
          '<div class="preview-block"><span class="stat-label">关键风险</span><ul class="bullet-list">' + risks + '</ul></div>'
      }
    };
  }

  /* POST /api/reviews
     req: { projectId, reviewer, scores, comments }
     resp: { code:0, data: ReviewRecord } */
  async function submitReview(payload) {
    await delay(700);
    // TODO: replace with fetch('/api/reviews', { method:'POST', ... })
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const seq = String((TB.state.reviewHistory || []).length + 12).padStart(3, '0');
    return {
      code: 0,
      data: {
        id: 'R-' + y + '-' + seq,
        date: y + '-' + m + '-' + d,
        project: payload.projectName,
        reviewer: payload.reviewer,
        score: payload.score,
        gate: payload.gate,
        status: '待归档'
      }
    };
  }

  TB.api = {
    delay,
    fetchDemands,
    createDemand,
    generateModelDraft,
    generateSolutionSummary,
    submitReview
  };
})();
