/* ==========================================================================
   app.js — 路由、事件委托、动作与全局交互
   ========================================================================== */
(function () {
  const U = TB.ui;
  const S = TB.state;
  const routes = ['overview', 'demands', 'cases', 'benchmark', 'capability', 'model', 'solution', 'review', 'roadmap', 'projects', 'value', 'guide'];

  function currentRoute() {
    const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return routes.indexOf(h) >= 0 ? h : 'overview';
  }

  function updateCounts() {
    const active = S.demands.filter((d) => d.status !== '已关闭').length;
    const dn = document.getElementById('nav-count-demands');
    const rn = document.getElementById('nav-count-review');
    if (dn) dn.textContent = active;
    if (rn) rn.textContent = 2;
  }

  function updateNav(route) {
    document.querySelectorAll('.nav-item[data-route]').forEach((a) => {
      const on = a.getAttribute('data-route') === route;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function render(scrollTop) {
    const route = currentRoute();
    S.route = route;
    const tool = U.toolByRoute(route);
    const view = document.getElementById('view');
    view.innerHTML = TB.views[route] ? TB.views[route]() : '<div class="empty"><strong>页面不存在</strong></div>';
    view.classList.remove('is-entering');
    if (scrollTop) {
      void view.offsetWidth;
      view.classList.add('is-entering');
    }
    document.body.setAttribute('data-page', route);
    updateNav(route);
    updateCounts();
    const crumb = document.getElementById('crumb-current');
    if (crumb) crumb.textContent = tool.name;
    document.title = tool.name + ' · 方案专家工具箱';
    if (scrollTop) window.scrollTo(0, 0);
  }

  function rerender() { render(false); }

  function toggleSidebar() {
    if (window.matchMedia('(max-width: 1024px)').matches) {
      document.body.classList.toggle('sidebar-open');
    } else {
      const collapsed = document.body.classList.toggle('sidebar-collapsed');
      S.sidebarCollapsed = collapsed;
      TB.saveState();
    }
  }

  function closeSidebar() {
    document.body.classList.remove('sidebar-open');
  }

  /* ---------------- search palette ---------------- */
  function paletteItems(q) {
    const query = (q || '').trim().toLowerCase();
    const tools = TB.TOOLS.filter((t) => {
      const blob = [t.name, t.desc, t.stage, t.code].join(' ').toLowerCase();
      return !query || blob.indexOf(query) >= 0;
    }).slice(0, 8);
    const demands = S.demands.filter((d) => {
      const blob = [d.id, d.title, d.domain, d.status].join(' ').toLowerCase();
      return query && blob.indexOf(query) >= 0;
    }).slice(0, 6);
    if (!tools.length && !demands.length) return '<div class="palette-empty">没有匹配结果，换个关键词试试。</div>';
    return tools.map((t) => (
      '<button class="palette-item" data-action="palette-go" data-route="' + t.route + '">' + U.icon(t.icon, 18) +
      '<span><strong>' + U.esc(t.name) + '</strong><span>' + U.esc(t.stage) + ' · ' + U.esc(t.desc) + '</span></span>' +
      '<span class="palette-code">' + t.code + '</span></button>'
    )).join('') + demands.map((d) => (
      '<button class="palette-item" data-action="palette-demand" data-id="' + d.id + '">' + U.icon('inbox', 18) +
      '<span><strong>' + U.esc(d.title) + '</strong><span>' + d.id + ' · ' + U.esc(d.domain) + ' · ' + U.esc(d.status) + '</span></span>' +
      '<span class="palette-code">REQ</span></button>'
    )).join('');
  }

  function openSearch() {
    closeSidebar();
    const root = document.getElementById('overlay-root');
    root.innerHTML = '<div class="overlay" data-action="close-overlay"><div class="palette" role="dialog" aria-modal="true" aria-label="快速搜索">' +
      '<div class="palette-input-row">' + U.icon('search', 18) + '<input id="palette-input" placeholder="搜索工具、需求…" autocomplete="off"><kbd>ESC</kbd></div>' +
      '<div class="palette-list" id="palette-list">' + paletteItems('') + '</div></div></div>';
    document.body.classList.add('no-scroll');
    const input = document.getElementById('palette-input');
    setTimeout(() => { if (input) input.focus(); }, 30);
    input.addEventListener('input', () => {
      const list = document.getElementById('palette-list');
      if (list) list.innerHTML = paletteItems(input.value);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = document.querySelector('#palette-list .palette-item');
        if (first) first.click();
      }
    });
  }

  /* ---------------- helpers ---------------- */
  function isMobile() { return window.matchMedia('(max-width: 1024px)').matches; }
  function go(route) {
    if (currentRoute() === route) rerender();
    else location.hash = '#/' + route;
  }
  function setLoading(btn, text) {
    if (!btn) return;
    btn.dataset.original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>' + (text || '处理中');
  }
  function restore(btn) {
    if (!btn) return;
    if (btn.dataset.original) btn.innerHTML = btn.dataset.original;
    btn.disabled = false;
  }
  function updateDemandPreview() {
    const form = document.getElementById('demand-form');
    if (!form) return;
    const val = (n) => Number((form.elements[n] && form.elements[n].value) || 0);
    const v = val('value'), u = val('urgency'), f = val('feasibility');
    const score = Math.round((v * 0.45 + u * 0.3 + f * 0.25) * 2 * 10) / 10;
    ['value', 'urgency', 'feasibility'].forEach((k) => {
      const out = document.getElementById('out-' + k);
      if (out) out.textContent = val(k);
    });
    const box = document.getElementById('demand-score-preview');
    if (box) {
      box.innerHTML = U.icon('gauge', 16) + '<div><strong>综合分 ' + score.toFixed(1) + ' / 10</strong><br>价值 ' + v + ' · 紧迫 ' + u + ' · 可行 ' + f + '；保存时会校验价值四问。</div>';
    }
  }

  function caseText(c) {
    return [
      c.title + '（' + c.industry + ' · ' + c.year + '）',
      '摘要：' + c.summary,
      '成效：' + c.metrics.map((m) => m.label + ' ' + m.from + ' → ' + m.to).join('；'),
      '可复用点：' + c.reusable.join('；'),
      '适用条件：' + c.conditions.join('；')
    ].join('\n');
  }

  function solutionText() {
    const s = S.solution;
    return [
      s.name + ' · 解决方案画布 V0.9',
      '发起人：' + s.sponsor,
      '业务目标：' + s.goal,
      '关键场景：' + (s.scenarios || []).join('、'),
      '能力组件：' + (s.components || []).join('、'),
      '数据与集成：' + (s.data || []).join('、'),
      '技术架构：' + (s.architecture || []).join('、'),
      '预期收益：' + (s.benefits || []).join('、'),
      '关键风险：' + (s.risks || []).join('、')
    ].join('\n');
  }

  function modelText() {
    return TB.DB.model.definitions.map((d) => d.title + '：\n' + (S.modelBlocks[d.key] || '') + '\n').join('\n');
  }

  /* ---------------- actions ---------------- */
  const actions = {
    'toggle-sidebar': () => toggleSidebar(),
    'close-sidebar': () => closeSidebar(),
    'close-overlay': () => U.closeOverlay(),
    'open-search': () => openSearch(),
    'palette-go': (el) => { U.closeOverlay(); go(el.dataset.route); },
    'go-route': (el) => { U.closeOverlay(); go(el.dataset.route); },
    'guide-jump': (el) => {
      const target = document.getElementById(el.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'guide-print': () => window.print(),
    'palette-demand': (el) => {
      U.closeOverlay();
      if (currentRoute() !== 'demands') location.hash = '#/demands';
      setTimeout(() => TB.views.openDemand(el.dataset.id), 90);
    },

    /* overview */
    'toggle-todo': (el) => {
      const t = S.todos.find((x) => x.id === el.dataset.id);
      if (!t) return;
      t.done = !t.done;
      TB.saveState();
      rerender();
    },

    /* demands */
    'open-add-demand': () => {
      TB.views.openAddDemand();
      setTimeout(updateDemandPreview, 20);
    },
    'demand-open': (el) => TB.views.openDemand(el.dataset.id),
    'demand-interview': () => TB.views.openInterviewGuide(),
    'demand-interview-copy': () => U.copy(TB.views.interviewText()),
    'reset-demand-filters': () => {
      S.demandFilters = { q: '', domain: 'all', type: 'all', status: 'all', sort: 'score' };
      TB.saveState();
      rerender();
    },
    'demand-status': (el) => {
      const d = S.demands.find((x) => x.id === el.dataset.id);
      if (!d) return;
      d.status = el.dataset.status;
      TB.saveState();
      U.closeOverlay();
      rerender();
      U.toast('需求已更新为「' + d.status + '」', 'success');
    },
    'submit-demand': async (el) => {
      const form = document.getElementById('demand-form');
      if (!form) return;
      const get = (n) => (form.elements[n] && String(form.elements[n].value || '').trim()) || '';
      const title = get('title');
      if (!title) {
        const input = form.elements['title'];
        if (input) { input.style.borderColor = 'var(--red)'; input.focus(); }
        U.toast('请先填写需求标题', 'warn');
        return;
      }
      const payload = {
        title: title,
        domain: get('domain'), type: get('type'), priority: get('priority'),
        owner: get('owner'), asker: get('asker'), kpi: get('kpi'),
        pain: get('pain'), impact: get('impact'), createdAt: '2026-12-06',
        value: Number(get('value') || 3), urgency: Number(get('urgency') || 3), feasibility: Number(get('feasibility') || 3),
        q: {
          who: !!get('asker'),
          impact: !!get('impact'),
          measure: !!get('kpi'),
          owner: !!get('owner')
        },
        tags: []
      };
      setLoading(el, '登记中');
      try {
        const res = await TB.api.createDemand(payload);
        S.demands.unshift(res.data);
        TB.saveState();
        U.closeOverlay();
        if (currentRoute() !== 'demands') location.hash = '#/demands';
        else rerender();
        U.toast('需求已登记：' + res.data.id, 'success');
      } catch (e) {
        U.toast('登记失败，请重试', 'warn');
        restore(el);
      }
    },

    /* cases */
    'case-open': (el) => TB.views.openCase(el.dataset.id),
    'case-star': (el) => {
      const id = el.dataset.id;
      const idx = S.starredCases.indexOf(id);
      if (idx >= 0) S.starredCases.splice(idx, 1);
      else S.starredCases.push(id);
      TB.saveState();
      U.toast(idx >= 0 ? '已取消收藏' : '已收藏案例', 'success');
      if (currentRoute() === 'cases') {
        TB.views.refreshCases();
        if (document.querySelector('.drawer')) TB.views.openCase(id);
      }
    },
    'case-filter': (el) => { S.caseFilter = el.dataset.value; TB.saveState(); TB.views.refreshCases(); rerender(); },
    'case-copy': (el) => {
      const c = TB.DB.cases.find((x) => x.id === el.dataset.id);
      if (c) U.copy(caseText(c));
    },
    'cases-export': () => {
      const list = S.starredCases.map((id) => TB.DB.cases.find((c) => c.id === id)).filter(Boolean);
      if (!list.length) { U.toast('还没有收藏案例', 'warn'); return; }
      U.copy(list.map(caseText).join('\n\n'));
    },

    /* benchmark */
    'benchmark-profile': (el) => { S.benchmarkProfile = el.dataset.profile; TB.saveState(); rerender(); },
    'benchmark-select': (el) => { S.benchmarkDim = el.dataset.dim; TB.saveState(); rerender(); },
    'benchmark-copy': () => {
      const profile = TB.DB.benchmark.profiles[S.benchmarkProfile] || TB.DB.benchmark.profiles.lighthouse;
      const lines = TB.DB.benchmark.dims.map((d) => d.name + '：当前 ' + d.current.toFixed(1) + ' / ' + profile.label + ' ' + profile.values[d.key].toFixed(1) + ' / 目标 ' + d.target.toFixed(1));
      U.copy('制造业务数字化成熟度对标（' + profile.label + '）\n' + lines.join('\n'));
    },

    /* capability */
    'cap-tab': (el) => { S.capTab = el.dataset.tab; TB.saveState(); rerender(); },
    'cap-mode': (el) => { S.capMode = el.dataset.mode; TB.saveState(); rerender(); },
    'cap-select': (el) => { S.capSelected = el.dataset.id; TB.saveState(); rerender(); },
    'cap-to-solution': (el) => {
      let cap = null, dom = null;
      TB.DB.capabilities.forEach((d) => d.caps.forEach((c) => { if (c.id === el.dataset.id) { cap = c; dom = d; } }));
      if (!cap) return;
      S.solution.name = cap.name + ' · 解决方案（草稿）';
      S.solution.goal = '解决「' + cap.pain + '」，通过' + cap.opportunity + '，支撑' + dom.name + '业务目标。';
      if (S.solution.components.indexOf(cap.name) < 0) S.solution.components.push(cap.name);
      TB.saveState();
      go('solution');
      U.toast('已将「' + cap.name + '」带入方案画布', 'success');
    },
    'cap-export': () => {
      const lines = [];
      TB.DB.capabilities.forEach((d) => {
        lines.push('【' + d.name + '】');
        d.caps.forEach((c) => lines.push('  ' + c.name + ' · 成熟度 ' + c.maturity.toFixed(1) + ' · ' + c.priority + ' · ' + c.opportunity));
      });
      U.copy(lines.join('\n'));
    },
    'process-select': (el) => { S.processSelected = el.dataset.id; TB.saveState(); rerender(); },
    'process-to-solution': (el) => {
      const p = TB.DB.process.find((x) => x.id === el.dataset.id);
      if (!p) return;
      S.solution.name = p.name + '环节数字化（草稿）';
      S.solution.goal = '解决「' + p.pain + '」，通过' + p.opportunity + '，提升端到端交付效率。';
      TB.saveState();
      go('solution');
      U.toast('已带入流程环节痛点', 'success');
    },

    /* model */
    'model-draft': async (el) => {
      setLoading(el, '生成中');
      try {
        const res = await TB.api.generateModelDraft(S.modelDomain);
        S.modelBlocks = Object.assign({}, TB.DB.model.defaults, res.data.blocks);
        TB.saveState();
        rerender();
        U.toast('已生成画布初稿，可继续修改', 'success');
      } catch (e) {
        U.toast('生成失败，请重试', 'warn');
        restore(el);
      }
    },
    'model-export': () => U.copy(modelText()),
    'model-reset': () => {
      S.modelBlocks = TB.clone(TB.DB.model.defaults);
      TB.saveState();
      rerender();
      U.toast('画布已重置为模板');
    },
    'toggle-component': (el) => {
      const comp = el.dataset.comp;
      const idx = S.solution.components.indexOf(comp);
      if (idx >= 0) S.solution.components.splice(idx, 1);
      else S.solution.components.push(comp);
      el.classList.toggle('is-active', idx < 0);
      TB.saveState();
      TB.views.refreshSolution();
    },

    /* solution */
    'solution-template': () => {
      S.solution = TB.clone(TB.DB.solution.defaults);
      TB.saveState();
      rerender();
      U.toast('已载入 APS 方案模板');
    },
    'solution-copy': () => U.copy(solutionText()),
    'solution-generate': async (el) => {
      const box = document.getElementById('solution-summary');
      if (box) box.innerHTML = '<div class="skeleton" style="height:12px;margin-bottom:8px"></div><div class="skeleton" style="height:12px;width:80%;margin-bottom:8px"></div><div class="skeleton" style="height:12px;width:60%"></div>';
      setLoading(el, '生成中');
      try {
        const res = await TB.api.generateSolutionSummary(S.solution);
        if (box) box.innerHTML = res.data.html;
        restore(el);
        U.toast('方案摘要已生成', 'success');
      } catch (e) {
        if (box) box.innerHTML = '<div class="hint">生成失败，请重试。</div>';
        restore(el);
        U.toast('生成失败', 'warn');
      }
    },

    /* review */
    'review-save': () => { TB.saveState(); U.toast('评审草稿已保存', 'success'); },
    'review-submit': async (el) => {
      const reviewer = (S.reviewReviewer || '').trim();
      if (!reviewer) { U.toast('请填写评审人', 'warn'); return; }
      const project = S.projects.find((p) => p.id === S.reviewProjectId);
      const score = TB.compute.reviewScore(S.reviewScores);
      const gate = TB.compute.gateOf(score);
      setLoading(el, '提交中');
      try {
        const res = await TB.api.submitReview({
          projectId: S.reviewProjectId,
          projectName: project ? project.name : '未命名方案',
          reviewer: reviewer,
          scores: S.reviewScores,
          comments: S.reviewComments,
          score: score,
          gate: gate.label
        });
        S.reviewHistory.unshift(res.data);
        TB.saveState();
        rerender();
        U.toast('评审已提交：' + gate.label + ' · ' + score.toFixed(1) + ' 分', 'success');
      } catch (e) {
        U.toast('提交失败，请重试', 'warn');
        restore(el);
      }
    },

    /* roadmap */
    'road-select': (el) => { S.roadmapSelected = el.dataset.id; TB.saveState(); rerender(); },
    'road-quarter': (el) => {
      S.quarterMap[el.dataset.id] = el.dataset.quarter;
      TB.saveState();
      rerender();
      U.toast('已排入 2027 ' + el.dataset.quarter, 'success');
    },
    'road-auto': () => {
      const sorted = TB.DB.initiatives.slice().sort((a, b) => (b.value * 0.6 + b.feasibility * 0.4) - (a.value * 0.6 + a.feasibility * 0.4));
      const slots = ['Q1', 'Q1', 'Q1', 'Q2', 'Q2', 'Q3', 'Q3', 'Q4', 'Q4'];
      sorted.forEach((it, i) => { S.quarterMap[it.id] = slots[i] || 'Q4'; });
      TB.saveState();
      rerender();
      U.toast('已按价值/可行性自动排期', 'success');
    },
    'road-copy': () => {
      const lines = ['2027 数字化落地路线图'];
      ['Q1', 'Q2', 'Q3', 'Q4'].forEach((q) => {
        const list = TB.DB.initiatives.filter((i) => (S.quarterMap[i.id] || i.quarter) === q);
        lines.push(q + '：' + (list.length ? list.map((i) => i.name + '（' + i.owner + '）').join('、') : '暂无'));
      });
      U.copy(lines.join('\n'));
    },
    'road-to-solution': (el) => {
      const it = TB.DB.initiatives.find((x) => x.id === el.dataset.id);
      if (!it) return;
      S.solution.name = it.name + ' · 解决方案（草稿）';
      S.solution.goal = '以「' + it.name + '」为抓手，目标收益：' + it.benefit + '；业务负责人：' + it.owner + '。';
      TB.saveState();
      go('solution');
      U.toast('已带入方案画布', 'success');
    },

    /* projects */
    'project-tab': (el) => { S.projectTab = el.dataset.tab; TB.saveState(); rerender(); },
    'project-open': (el) => TB.views.openProject(el.dataset.id),
    'project-move': (el) => {
      const p = S.projects.find((x) => x.id === el.dataset.id);
      if (!p) return;
      const order = ['待启动', '进行中', '待验收', '已上线'];
      let idx = order.indexOf(p.status);
      idx += el.dataset.dir === 'next' ? 1 : -1;
      idx = Math.max(0, Math.min(order.length - 1, idx));
      p.status = order[idx];
      if (p.status === '已上线') p.progress = 100;
      TB.saveState();
      rerender();
      U.toast('已更新为「' + p.status + '」', 'success');
    },
    'open-add-project': () => TB.views.openAddProject(),
    'submit-project': (el) => {
      const form = document.getElementById('project-form');
      if (!form) return;
      const get = (n) => String((form.elements[n] && form.elements[n].value) || '').trim();
      const name = get('name');
      if (!name) { U.toast('请填写项目名称', 'warn'); return; }
      const maxNo = S.projects.reduce((m, p) => Math.max(m, parseInt(String(p.id).replace(/\D/g, ''), 10) || 0), 0);
      S.projects.push({
        id: 'P-' + String(maxNo + 1).padStart(3, '0'),
        name: name,
        domain: get('domain') || '生产执行',
        status: get('status') || '待启动',
        progress: get('status') === '已上线' ? 100 : 0,
        owner: get('owner') || '待定',
        due: get('due') || '2027-06-30',
        risk: get('risk') || 'mid',
        health: 72,
        priority: get('priority') || 'P2'
      });
      TB.saveState();
      U.closeOverlay();
      S.projectTab = 'board';
      rerender();
      U.toast('项目已创建', 'success');
    },
    'raid-filter': (el) => { S.raidType = el.dataset.type; TB.saveState(); rerender(); },
    'raid-toggle': (el) => {
      const r = TB.DB.raid.find((x) => x.id === el.dataset.id);
      if (!r) return;
      S.raidStatus = S.raidStatus || {};
      const current = S.raidStatus[r.id] || r.status;
      S.raidStatus[r.id] = current === '已关闭' ? '待处理' : '已关闭';
      TB.saveState();
      rerender();
      U.toast('RAID 状态已更新');
    },
    'projects-copy': () => {
      const counts = ['待启动', '进行中', '待验收', '已上线'].map((s) => s + ' ' + S.projects.filter((p) => p.status === s).length).join(' / ');
      const risks = TB.DB.raid.filter((r) => r.severity === 'high').map((r) => r.title);
      U.copy('项目周报（截至 2026-12-06）\n项目状态：' + counts + '\n重点风险：' + (risks.length ? risks.join('；') : '无') + '\n需要决策：APS 一期评审、SRM 立项、主数据范围确认');
    },

    /* value */
    'value-period': (el) => { S.valuePeriod = el.dataset.period; TB.saveState(); rerender(); },
    'kpi-open': (el) => TB.views.openKpi(el.dataset.id),
    'value-export': () => {
      const period = S.valuePeriod === 'year' ? '年度' : '本季度';
      const lines = S.valuePeriod === 'year'
        ? TB.DB.valueKpis.map((k) => k.name + '：基线 ' + k.baseline + ' → 当前 ' + k.actualYear + ' → 目标 ' + k.target + ' ' + k.unit)
        : TB.DB.valueKpis.map((k) => k.name + '：基线 ' + k.baseline + ' → 当前 ' + k.actualQuarter + ' → 目标 ' + k.target + ' ' + k.unit);
      const plan = TB.DB.benefits.reduce((a, b) => a + b.plan, 0);
      const actual = TB.DB.benefits.reduce((a, b) => a + b.actual, 0);
      U.copy('价值复盘（' + period + '）\n' + lines.join('\n') + '\n收益兑现：' + actual + ' / ' + plan + ' 万元');
    }
  };

  /* ---------------- event wiring ---------------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    if (action === 'close-overlay') {
      if (el.classList.contains('overlay') && e.target !== el) return;
    }
    if (action === 'close-sidebar' || action === 'toggle-sidebar') {
      /* allowed */
    } else {
      e.preventDefault();
    }
    const fn = actions[action];
    if (fn) fn(el, e);
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-demand-search]')) {
      S.demandFilters.q = t.value;
      TB.views.refreshDemands();
      return;
    }
    if (t.matches('[data-case-search]')) {
      S.caseQuery = t.value;
      TB.views.refreshCases();
      return;
    }
    if (t.matches('[data-score-input]')) {
      updateDemandPreview();
      return;
    }
    if (t.matches('[data-review-dim]')) {
      S.reviewScores[t.dataset.reviewDim] = Number(t.value);
      TB.saveState();
      TB.views.refreshReview();
      return;
    }
    if (t.matches('[data-review-comment]')) {
      S.reviewComments = S.reviewComments || {};
      S.reviewComments[t.dataset.reviewComment] = t.value;
      TB.saveState();
      return;
    }
    if (t.matches('[data-review-reviewer]')) {
      S.reviewReviewer = t.value;
      TB.saveState();
      return;
    }
    if (t.matches('[data-sol-field]')) {
      S.solution[t.dataset.solField] = t.value;
      TB.saveState();
      TB.views.refreshSolution();
      return;
    }
    if (t.matches('[data-sol-list]')) {
      S.solution[t.dataset.solList] = t.value.split('\n').map((x) => x.trim()).filter(Boolean);
      TB.saveState();
      TB.views.refreshSolution();
      return;
    }
    if (t.matches('[data-model-block]')) {
      S.modelBlocks[t.dataset.modelBlock] = t.innerText;
      TB.saveState();
      const st = document.getElementById('model-save-state');
      if (st) { st.innerHTML = '<span class="dot" style="background:var(--amber)"></span>保存中…'; setTimeout(() => { if (st) st.innerHTML = '<span class="dot"></span>已自动保存'; }, 500); }
      return;
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-demand-filter]')) {
      S.demandFilters[t.dataset.demandFilter] = t.value;
      TB.saveState();
      TB.views.refreshDemands();
      return;
    }
    if (t.matches('[data-demand-sort]')) {
      S.demandFilters.sort = t.value;
      TB.saveState();
      TB.views.refreshDemands();
      return;
    }
    if (t.matches('[data-model-domain]')) {
      S.modelDomain = t.value;
      TB.saveState();
      U.toast('已切换到「' + t.value + '」业务域');
      return;
    }
    if (t.matches('[data-review-project]')) {
      S.reviewProjectId = t.value;
      S.reviewScores = TB.clone(TB.DB.reviewPresets[t.value] || { value: 3, completeness: 3, feasibility: 3, architecture: 3, cost: 3, risk: 3 });
      S.reviewComments = {};
      TB.saveState();
      rerender();
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
    if (e.key === 'Escape') {
      U.closeOverlay();
      closeSidebar();
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-action][role="button"], .case-card[data-action], .bubble[data-action]')) {
      e.preventDefault();
      if (typeof e.target.click === 'function') e.target.click();
      else e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  document.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item, .brand');
    if (navItem && isMobile()) closeSidebar();
  });

  window.addEventListener('hashchange', () => render(true));

  /* ---------------- boot ---------------- */
  TB.loadState();
  if (!location.hash) location.hash = '#/overview';
  if (S.sidebarCollapsed && !isMobile()) document.body.classList.add('sidebar-collapsed');
  render(true);
})();
