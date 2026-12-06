/* ==========================================================================
   state.js — 轻量状态层 + localStorage 持久化
   ========================================================================== */
window.TB = window.TB || {};

(function () {
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const DB = TB.DB;
  const STORAGE_KEY = 'sx-toolbox-v1';

  function initialQuarterMap() {
    const map = {};
    DB.initiatives.forEach((i) => { map[i.id] = i.quarter; });
    return map;
  }

  const defaults = {
    route: 'overview',
    sidebarCollapsed: false,
    demands: clone(DB.demands),
    demandFilters: { q: '', domain: 'all', type: 'all', status: 'all', sort: 'score' },
    caseFilter: 'all',
    caseQuery: '',
    starredCases: ['C-001', 'C-005'],
    benchmarkProfile: 'lighthouse',
    benchmarkDim: 'plan',
    capTab: 'map',
    capMode: 'maturity',
    capSelected: 'PL-03',
    processSelected: 'PS-04',
    modelDomain: '计划管理',
    modelBlocks: clone(DB.model.defaults),
    solution: clone(DB.solution.defaults),
    reviewProjectId: 'P-002',
    reviewReviewer: '林知远',
    reviewScores: clone(DB.reviewPresets['P-002']),
    reviewComments: {},
    reviewHistory: clone(DB.reviewHistory),
    roadmapSelected: 'I-001',
    quarterMap: initialQuarterMap(),
    projects: clone(DB.projects),
    projectTab: 'board',
    raidType: 'all',
    raidStatus: {},
    valuePeriod: 'year',
    todos: clone(DB.todos),
    focusDone: false
  };

  let state = clone(defaults);

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;
      Object.keys(defaults).forEach((key) => {
        if (saved[key] !== undefined) state[key] = saved[key];
      });
      // 对嵌套对象做一次补全，兼容旧版本数据
      state.modelBlocks = Object.assign({}, defaults.modelBlocks, saved.modelBlocks || {});
      state.solution = Object.assign({}, defaults.solution, saved.solution || {});
      state.demandFilters = Object.assign({}, defaults.demandFilters, saved.demandFilters || {});
      state.quarterMap = Object.assign({}, defaults.quarterMap, saved.quarterMap || {});
      state.reviewScores = Object.assign({}, defaults.reviewScores, saved.reviewScores || {});
      if (!Array.isArray(state.demands) || !state.demands.length) state.demands = clone(DB.demands);
      if (!Array.isArray(state.projects) || !state.projects.length) state.projects = clone(DB.projects);
    } catch (e) {
      state = clone(defaults);
    }
  }

  let timer = null;
  function save() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        const snapshot = {};
        Object.keys(defaults).forEach((key) => { snapshot[key] = state[key]; });
        delete snapshot.route;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch (e) {
        /* localStorage 不可用时静默降级 */
      }
    }, 160);
  }

  function reset() {
    state = clone(defaults);
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* noop */ }
  }

  /* ---------- 业务计算 ---------- */
  function demandScore(d) {
    return Math.round((d.value * 0.45 + d.urgency * 0.3 + d.feasibility * 0.25) * 2 * 10) / 10;
  }
  function demandRisk(d) {
    const passed = ['who', 'impact', 'measure', 'owner'].filter((k) => d.q && d.q[k]).length;
    if (passed >= 3) return 'low';
    if (passed === 2) return 'mid';
    return 'high';
  }
  function reviewScore(scores) {
    let total = 0;
    DB.reviewDims.forEach((d) => { total += (scores[d.key] || 0) * d.weight / 100; });
    return Math.round(total * 10) / 10;
  }
  function gateOf(score) {
    if (score >= 4) return { label: '通过', tone: 'pass', desc: '方案达到立项与推进要求。' };
    if (score >= 3.3) return { label: '有条件通过', tone: 'cond', desc: '需按评审意见补齐后进入下一阶段。' };
    return { label: '退回完善', tone: 'reject', desc: '关键条件不满足，暂不进入实施。' };
  }
  function levelLabel(level) {
    if (level < 1.8) return 'L1 规划级';
    if (level < 2.6) return 'L2 规范级';
    if (level < 3.4) return 'L3 集成级';
    if (level < 4.2) return 'L4 优化级';
    return 'L5 引领级';
  }
  function project(id) { return state.projects.find((p) => p.id === id); }
  function initiative(id) { return DB.initiatives.find((i) => i.id === id); }
  function domainClass(level) {
    if (level < 2) return 'lv1';
    if (level < 2.8) return 'lv2';
    if (level < 3.6) return 'lv3';
    if (level < 4.3) return 'lv4';
    return 'lv5';
  }

  TB.state = state;
  TB.stateDefaults = defaults;
  TB.compute = {
    demandScore,
    demandRisk,
    reviewScore,
    gateOf,
    levelLabel,
    domainClass
  };
  TB.getProject = project;
  TB.getInitiative = initiative;
  TB.saveState = save;
  TB.loadState = load;
  TB.resetState = reset;
  TB.clone = clone;
})();
