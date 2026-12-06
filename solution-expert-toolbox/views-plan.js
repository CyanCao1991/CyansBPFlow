/* ==========================================================================
   views-plan.js — 总览 / 需求雷达 / 案例智库 / 标杆对标
   ========================================================================== */
(function () {
  const U = TB.ui;
  const S = TB.state;
  const DB = TB.DB;

  function head(route, title, lede, actions) {
    const t = U.toolByRoute(route);
    return U.pageHead({ kick: t.code + ' / ' + t.stage + ' / ' + t.name, title: title, lede: lede, actions: actions });
  }

  /* ============================ 工作台总览 ============================ */
  TB.views.overview = function () {
    const activeDemands = S.demands.filter((d) => d.status !== '已关闭');
    const highValue = activeDemands.filter((d) => TB.compute.demandScore(d) >= 8).length;
    const avgHealth = Math.round(S.projects.reduce((a, p) => a + p.health, 0) / S.projects.length);
    const planTotal = DB.benefits.reduce((a, b) => a + b.plan, 0);
    const actualTotal = DB.benefits.reduce((a, b) => a + b.actual, 0);
    const realize = Math.round((actualTotal / planTotal) * 100);

    const kpis = [
      { label: '在管项目', value: S.projects.length, unit: '个', delta: '+2', note: '较上季度', tone: 'rust', icon: 'kanban' },
      { label: '待评估需求', value: activeDemands.filter((d) => d.status === '待评估').length, unit: '条', delta: highValue + ' 条高价值', note: '综合分 ≥ 8.0', tone: 'amber', icon: 'inbox' },
      { label: '本季方案评审', value: 5, unit: '场', delta: '2 场待办', note: '含 APS 一期', tone: 'teal', icon: 'clipboard' },
      { label: '价值兑现率', value: realize, unit: '%', delta: '+9pt', note: '年度计划口径', tone: 'ink', icon: 'trend' }
    ];

    const kpiHtml = kpis.map((k) => (
      '<article class="kpi-card tone-' + k.tone + '">' +
      '<div class="kpi-top"><span class="stat-label">' + U.esc(k.label) + '</span>' + U.icon(k.icon, 17) + '</div>' +
      '<div class="kpi-val"><b>' + k.value + '</b><span>' + U.esc(k.unit) + '</span></div>' +
      '<div class="kpi-foot"><span class="delta up">' + U.esc(k.delta) + '</span> ' + U.esc(k.note) + '</div>' +
      '</article>'
    )).join('');

    const stages = [
      { name: '洞察预研', count: activeDemands.length, unit: '条需求', pct: 92, route: 'demands' },
      { name: '建模设计', count: DB.capabilities.length, unit: '个业务域', pct: 64, route: 'capability' },
      { name: '方案评审', count: 5, unit: '场评审', pct: 55, route: 'review' },
      { name: '交付落地', count: S.projects.filter((p) => p.status !== '已上线').length, unit: '个在途项目', pct: 78, route: 'projects' },
      { name: '运营价值', count: DB.valueKpis.length, unit: '个价值指标', pct: 68, route: 'value' }
    ];
    const pipeHtml = stages.map((st, i) => (
      '<a class="pipe-stage" href="#/' + st.route + '">' +
      '<span class="mono">0' + (i + 1) + '</span>' +
      '<strong>' + st.name + '</strong>' +
      '<b>' + st.count + '<small>' + U.esc(st.unit) + '</small></b>' +
      U.bar(st.pct, i === 2 ? 'rust' : 'ink') +
      '</a>'
    )).join('');

    const decisionHtml = DB.decisions.map((d) => (
      '<div class="decision-item">' +
      '<span class="decision-dot ' + (d.tone === 'amber' ? 'amber' : d.tone === 'teal' ? 'teal' : '') + '"></span>' +
      '<div class="decision-main"><strong>' + U.esc(d.title) + '</strong>' +
      '<div class="decision-meta"><span>' + U.esc(d.meta) + '</span><span>·</span><span>' + U.esc(d.due) + '</span></div></div>' +
      '<a class="btn sm" href="#/' + d.route + '">' + U.esc(d.action) + '</a>' +
      '</div>'
    )).join('');

    const typeCounts = [
      { name: '价值需求', tone: 'teal', color: '#0f6b60' },
      { name: '交差需求', tone: 'amber', color: '#b97a12' },
      { name: '合规需求', tone: 'rust', color: '#c94f27' }
    ].map((t) => ({ name: t.name, color: t.color, count: S.demands.filter((d) => d.type === t.name).length }));
    const typeTotal = typeCounts.reduce((a, t) => a + t.count, 0) || 1;
    const mixHtml = typeCounts.map((t) => '<span class="mix-seg" style="width:' + (t.count / typeTotal * 100) + '%;background:' + t.color + '"></span>').join('');
    const mixLegend = typeCounts.map((t) => '<span class="mix-item"><i style="background:' + t.color + '"></i>' + t.name + '<b>' + t.count + '</b></span>').join('');

    const healthHtml = S.projects.slice().sort((a, b) => a.health - b.health).slice(0, 4).map((p) => (
      '<div class="health-row">' +
      '<div class="health-name"><strong>' + U.esc(p.name) + '</strong><span>' + U.esc(p.domain) + ' · ' + U.esc(p.status) + '</span></div>' +
      U.bar(p.health, p.health < 70 ? 'red' : p.health < 80 ? 'amber' : 'teal') +
      '<span class="mono">' + p.health + '</span>' +
      '</div>'
    )).join('');

    const toolList = TB.TOOLS.filter((t) => t.route !== 'overview' && t.route !== 'guide');
    const toolHtml = toolList.map((t) => (
      '<a class="tool-card" href="#/' + t.route + '">' +
      '<span class="tool-card-top">' + U.icon(t.icon, 19) + '<span class="tool-code">' + t.code + '</span></span>' +
      '<strong>' + U.esc(t.name) + '</strong>' +
      '<p>' + U.esc(t.desc) + '</p>' +
      '</a>'
    )).join('');

    const todoHtml = S.todos.map((t) => (
      '<button class="todo-item" data-action="toggle-todo" data-id="' + t.id + '">' +
      '<span class="todo-check ' + (t.done ? 'is-done' : '') + '">' + (t.done ? U.icon('check', 12) : '') + '</span>' +
      '<span class="todo-text ' + (t.done ? 'is-done' : '') + '">' + U.esc(t.text) + '</span>' +
      '<span class="mono">' + U.esc(t.due) + '</span>' +
      '</button>'
    )).join('');

    const activityHtml = DB.activity.map((a) => (
      '<div class="activity-item"><time>' + U.esc(a.time) + '</time><span>' + U.esc(a.text) + '</span></div>'
    )).join('');

    return head('overview', '把业务问题，翻译成可落地的数字化方案。',
      '一套覆盖洞察、建模、方案、评审、交付与价值运营的工作台；当前服务制造事业部 7 个核心业务域、' + S.projects.length + ' 个在管项目。',
      '<button class="btn primary" data-action="open-add-demand">' + U.icon('plus', 16) + '登记需求</button>' +
      '<a class="btn" href="#/review">' + U.icon('clipboard', 16) + '发起评审</a>') +
      '<div class="hero-band">' +
      '<div class="hero-main"><span class="mono">' + U.esc(DB.focus.time) + '</span>' +
      '<h2>' + U.esc(DB.focus.title) + '</h2><p>' + U.esc(DB.focus.desc) + '</p>' +
      '<div class="hero-actions"><a class="btn signal" href="#/' + DB.focus.primary.route + '">' + U.esc(DB.focus.primary.label) + U.icon('arrow-right', 15) + '</a>' +
      '<a class="btn" href="#/' + DB.focus.secondary.route + '">' + U.esc(DB.focus.secondary.label) + '</a></div></div>' +
      '<div class="hero-side"><div class="hero-stat"><b>' + avgHealth + '</b><span>项目平均健康分</span></div>' +
      '<div class="hero-stat"><b>' + DB.decisions.length + '</b><span>项待你决策</span></div></div>' +
      '</div>' +
      '<div class="kpi-row">' + kpiHtml + '</div>' +
      '<div class="grid-2" style="margin-top:16px">' +
      '<section class="panel">' + U.panelHead('全周期推进', 'LIFECYCLE') + '<div class="pipeline">' + pipeHtml + '</div></section>' +
      '<section class="panel">' + U.panelHead('需要你决策', 'DECISIONS', '<a class="btn ghost sm" href="#/projects">全部</a>') + '<div class="decision-list">' + decisionHtml + '</div></section>' +
      '</div>' +
      '<div class="grid-2" style="margin-top:16px">' +
      '<section class="panel">' + U.panelHead('需求价值构成', 'DEMAND MIX') + '<div class="panel-body"><div class="mix-bar">' + mixHtml + '</div><div class="mix-legend">' + mixLegend + '</div></div></section>' +
      '<section class="panel">' + U.panelHead('项目健康度', 'HEALTH', '<a class="btn ghost sm" href="#/projects">进入作战室</a>') + '<div>' + healthHtml + '</div></section>' +
      '</div>' +
      '<div class="grid-2" style="margin-top:16px">' +
      '<section class="panel">' + U.panelHead('今日待办', 'TODAY', '<span class="panel-meta">' + S.todos.filter((t) => t.done).length + ' / ' + S.todos.length + '</span>') + '<div>' + todoHtml + '</div></section>' +
      '<section class="panel">' + U.panelHead('最近动态', 'ACTIVITY') + '<div>' + activityHtml + '</div></section>' +
      '</div>' +
      U.sectionLabel('工具索引 / ' + toolList.length + ' TOOLS') +
      '<div class="tool-grid">' + toolHtml + '</div>';
  };

  /* ============================ 需求雷达 ============================ */
  function filteredDemands() {
    const f = S.demandFilters;
    const q = (f.q || '').trim().toLowerCase();
    let list = S.demands.filter((d) => {
      if (f.domain !== 'all' && d.domain !== f.domain) return false;
      if (f.type !== 'all' && d.type !== f.type) return false;
      if (f.status !== 'all' && d.status !== f.status) return false;
      if (q) {
        const blob = [d.id, d.title, d.domain, d.owner, d.asker, (d.tags || []).join(' ')].join(' ').toLowerCase();
        if (blob.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (f.sort === 'date') list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    else if (f.sort === 'priority') list.sort((a, b) => String(a.priority).localeCompare(String(b.priority)));
    else list.sort((a, b) => TB.compute.demandScore(b) - TB.compute.demandScore(a));
    return list;
  }

  function demandRows() {
    const list = filteredDemands();
    if (!list.length) {
      return U.empty('没有符合条件的备选需求', '调整业务域、类型或状态筛选，或直接登记一条新需求。', 'inbox',
        '<button class="btn sm" data-action="reset-demand-filters">清除筛选</button>');
    }
    return '<div class="table-wrap"><table class="table"><thead><tr>' +
      '<th>需求</th><th>业务域</th><th>类型</th><th>综合分</th><th>交差风险</th><th>状态</th><th>负责人</th>' +
      '</tr></thead><tbody>' +
      list.map((d) => {
        const score = TB.compute.demandScore(d);
        const risk = TB.compute.demandRisk(d);
        return '<tr class="clickable" data-action="demand-open" data-id="' + d.id + '">' +
          '<td><div class="demand-title"><div><strong>' + U.esc(d.title) + '</strong><span class="mono">' + d.id + ' · ' + U.esc(d.asker) + '</span></div></div></td>' +
          '<td>' + U.esc(d.domain) + '</td>' +
          '<td>' + U.badge(d.type, U.statusTone[d.type]) + '</td>' +
          '<td><div class="score-cell"><b>' + score.toFixed(1) + '</b>' + U.bar(score * 10, score >= 8 ? 'teal' : score >= 6.5 ? 'amber' : 'red') + '</div></td>' +
          '<td>' + U.badge(risk === 'high' ? '高风险' : risk === 'mid' ? '中风险' : '低风险', U.statusTone[risk]) + '</td>' +
          '<td>' + U.badge(d.status, U.statusTone[d.status]) + '</td>' +
          '<td><span class="sub">' + U.esc(d.owner) + '</span></td>' +
          '</tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  TB.views.refreshDemands = function () {
    const box = document.getElementById('demand-list');
    const count = document.getElementById('demand-list-count');
    if (box) box.innerHTML = demandRows();
    if (count) count.textContent = '共 ' + filteredDemands().length + ' 条';
  };

  function demandDrawer(d) {
    const score = TB.compute.demandScore(d);
    const risk = TB.compute.demandRisk(d);
    const checks = [
      { key: 'who', label: '解决谁的什么问题', hint: '有明确提出人与业务角色' },
      { key: 'impact', label: '不做会怎样', hint: '有可描述的业务影响' },
      { key: 'measure', label: '如何衡量成功', hint: '有可量化的业务指标' },
      { key: 'owner', label: '谁为结果负责', hint: '有明确的业务负责人' }
    ];
    const checkHtml = checks.map((c) => {
      const pass = d.q && d.q[c.key];
      return '<div class="check-item ' + (pass ? 'pass' : 'fail') + '">' + U.icon(pass ? 'check-circle' : 'alert', 16) +
        '<div><strong>' + c.label + '</strong><span>' + (pass ? c.hint : '缺失：' + c.hint) + '</span></div></div>';
    }).join('');
    const diagClass = risk === 'high' ? 'diag-high' : risk === 'mid' ? 'diag-mid' : 'diag-low';
    const diagTitle = risk === 'high' ? '交差风险高 · 建议退回澄清' : risk === 'mid' ? '交差风险中 · 需补充价值证据' : '价值证据较完整 · 可进入评估';
    const diagText = risk === 'high'
      ? '该需求缺少可量化指标或明确责任人，容易变成“交差需求”。建议先与提出人对齐业务目标与结果负责人，再进入方案阶段。'
      : risk === 'mid'
        ? '需求方向成立，但衡量方式或影响描述不完整。建议补充基线数据与目标值，避免上线后无法证明价值。'
        : '四项价值问题均有回答，可作为方案输入。下一步建议补充现状流程与数据基础，进入预研。';

    const statusFlow = { '待评估': '调研中', '调研中': '已立项', '已立项': '已关闭', '已关闭': '' };
    const next = statusFlow[d.status];
    const footer = '<button class="btn" data-action="close-overlay">关闭</button>' +
      (next ? '<button class="btn primary" data-action="demand-status" data-id="' + d.id + '" data-status="' + next + '">' +
        (next === '已关闭' ? '关闭需求' : '推进到「' + next + '」') + '</button>' : '');

    const body =
      '<div class="chip-row" style="margin-bottom:14px">' + U.badge(d.type, U.statusTone[d.type]) + U.badge(d.priority, U.statusTone[d.priority]) + U.badge(d.status, U.statusTone[d.status]) +
      (d.tags || []).map((t) => '<span class="tag">' + U.esc(t) + '</span>').join('') + '</div>' +
      '<div class="diag ' + diagClass + '" style="margin-bottom:14px">' + U.icon(risk === 'low' ? 'check-circle' : 'alert', 18) +
      '<div><strong>' + diagTitle + '</strong><p>' + diagText + '</p></div></div>' +
      '<div class="section-title-sm">价值四问 <span class="mono">VALUE CHECK</span></div>' +
      '<div class="checklist" style="margin-bottom:16px">' + checkHtml + '</div>' +
      '<div class="section-title-sm">价值评分 <span class="mono">SCORE ' + score.toFixed(1) + ' / 10</span></div>' +
      '<div class="score-grid" style="margin-bottom:16px">' +
      ['业务价值|' + d.value, '紧迫度|' + d.urgency, '可行性|' + d.feasibility].map((pair) => {
        const parts = pair.split('|');
        return '<div class="score-line"><span>' + parts[0] + '</span>' + U.bar(parts[1] * 20, 'ink') + '<b>' + parts[1] + '</b></div>';
      }).join('') + '</div>' +
      '<div class="detail-grid">' +
      '<div class="detail-field"><span class="stat-label">提出人</span><strong>' + U.esc(d.asker) + '</strong></div>' +
      '<div class="detail-field"><span class="stat-label">负责人</span><strong>' + U.esc(d.owner) + '</strong></div>' +
      '<div class="detail-field"><span class="stat-label">提出日期</span><strong>' + U.esc(d.createdAt) + '</strong></div>' +
      '<div class="detail-field"><span class="stat-label">衡量指标</span><strong>' + U.esc(d.kpi || '未定义') + '</strong></div>' +
      '<div class="detail-field" style="grid-column:1/-1"><span class="stat-label">现状痛点</span><p>' + U.esc(d.pain) + '</p></div>' +
      '<div class="detail-field" style="grid-column:1/-1"><span class="stat-label">业务影响</span><p>' + U.esc(d.impact || '未描述') + '</p></div>' +
      '</div>';

    U.drawer({ title: d.title, sub: d.id + ' · ' + d.domain + ' · ' + d.createdAt, body: body, footer: footer });
  }

  function addDemandModal() {
    const domains = Array.from(new Set(S.demands.map((d) => d.domain)));
    const body =
      '<form id="demand-form" class="stack" onsubmit="return false">' +
      '<div class="field"><label>需求标题 <span class="req">*</span></label><input class="input" name="title" placeholder="例如：排产结果按设备能力自动校正" maxlength="60"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label>业务域</label><select class="select" name="domain">' + domains.map((x) => '<option>' + U.esc(x) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>需求类型</label><select class="select" name="type"><option>价值需求</option><option>交差需求</option><option>合规需求</option><option>技术债</option></select></div>' +
      '</div>' +
      '<div class="field-row">' +
      '<div class="field"><label>提出人</label><input class="input" name="asker" placeholder="姓名 / 角色"></div>' +
      '<div class="field"><label>业务负责人</label><input class="input" name="owner" placeholder="谁为结果负责"></div>' +
      '</div>' +
      '<div class="field-row">' +
      '<div class="field"><label>优先级</label><select class="select" name="priority"><option>P1</option><option>P0</option><option selected>P2</option><option>P3</option></select></div>' +
      '<div class="field"><label>衡量指标</label><input class="input" name="kpi" placeholder="例如：单均拣货时长（分钟）"></div>' +
      '</div>' +
      '<div class="field"><label>现状痛点</label><textarea class="textarea" name="pain" placeholder="具体到环节、频率与耗时"></textarea></div>' +
      '<div class="field"><label>业务影响</label><textarea class="textarea" name="impact" placeholder="不做会怎样？用数字或损失描述"></textarea></div>' +
      '<div class="grid-3">' +
      ['value|业务价值|4', 'urgency|紧迫度|3', 'feasibility|可行性|3'].map((x) => {
        const p = x.split('|');
        return '<div class="field"><label>' + p[1] + ' <span class="mono" style="color:var(--rust)" id="out-' + p[0] + '">' + p[2] + '</span></label>' +
          '<input type="range" min="1" max="5" step="1" value="' + p[2] + '" name="' + p[0] + '" data-score-input="' + p[0] + '">' +
          '<div class="slider-ticks"><span>1</span><span>3</span><span>5</span></div></div>';
      }).join('') + '</div>' +
      '<div class="callout" id="demand-score-preview">' + U.icon('gauge', 16) + '<div><strong>综合分 7.4 / 10</strong><br>价值 4 · 紧迫 3 · 可行 3；登记后可继续补充证据。</div></div>' +
      '</form>';
    U.modal({
      title: '登记业务需求',
      sub: '价值四问会在保存时自动校验；缺口会被标记为交差风险。',
      body: body,
      footer: '<button class="btn" data-action="close-overlay">取消</button>' +
        '<button class="btn primary" id="demand-submit" data-action="submit-demand">' + U.icon('check', 15) + '登记需求</button>',
      size: 'lg'
    });
  }

  TB.views.demands = function () {
    const active = S.demands.filter((d) => d.status !== '已关闭');
    const highValue = active.filter((d) => TB.compute.demandScore(d) >= 8).length;
    const highRisk = active.filter((d) => TB.compute.demandRisk(d) === 'high').length;
    const pending = active.filter((d) => d.status === '待评估').length;
    const domains = Array.from(new Set(S.demands.map((d) => d.domain)));
    const f = S.demandFilters;

    return head('demands', '先把需求里的“水分”挤掉。',
      '用价值四问与综合评分清洗需求池：解决谁的什么问题、不做会怎样、如何衡量、谁为结果负责。',
      '<button class="btn" data-action="demand-interview">' + U.icon('message', 15) + '访谈提纲</button>' +
      '<button class="btn primary" data-action="open-add-demand">' + U.icon('plus', 16) + '登记需求</button>') +
      '<div class="stats-strip">' +
      '<div class="stat-tile"><span class="stat-label">活跃需求</span><b>' + active.length + '<small>条</small></b><span class="sub">已关闭 ' + (S.demands.length - active.length) + ' 条</span></div>' +
      '<div class="stat-tile"><span class="stat-label">高价值</span><b>' + highValue + '<small>条</small></b><span class="sub">综合分 ≥ 8.0</span></div>' +
      '<div class="stat-tile"><span class="stat-label">交差风险</span><b>' + highRisk + '<small>条</small></b><span class="sub">价值四问缺 2 项以上</span></div>' +
      '<div class="stat-tile"><span class="stat-label">待评估</span><b>' + pending + '<small>条</small></b><span class="sub">需要排优先级</span></div>' +
      '</div>' +
      '<section class="panel">' +
      '<div class="toolbar">' +
      '<div class="search-input">' + U.icon('search', 15) + '<input class="input" data-demand-search placeholder="搜索需求、业务域、负责人" value="' + U.esc(f.q) + '"></div>' +
      '<select class="select" data-demand-filter="domain"><option value="all">全部业务域</option>' + domains.map((x) => '<option value="' + U.esc(x) + '"' + (f.domain === x ? ' selected' : '') + '>' + U.esc(x) + '</option>').join('') + '</select>' +
      '<select class="select" data-demand-filter="type"><option value="all">全部类型</option>' + ['价值需求', '交差需求', '合规需求', '技术债'].map((x) => '<option' + (f.type === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
      '<select class="select" data-demand-filter="status"><option value="all">全部状态</option>' + ['待评估', '调研中', '已立项', '已关闭'].map((x) => '<option' + (f.status === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
      '<select class="select" data-demand-sort aria-label="排序"><option value="score"' + (f.sort === 'score' ? ' selected' : '') + '>按综合分</option><option value="date"' + (f.sort === 'date' ? ' selected' : '') + '>按时间</option><option value="priority"' + (f.sort === 'priority' ? ' selected' : '') + '>按优先级</option></select>' +
      '<span class="toolbar-count" id="demand-list-count">共 ' + filteredDemands().length + ' 条</span>' +
      '</div>' +
      '<div id="demand-list">' + demandRows() + '</div>' +
      '</section>';
  };

  /* ============================ 案例智库 ============================ */
  function filteredCases() {
    const q = (S.caseQuery || '').trim().toLowerCase();
    return DB.cases.filter((c) => {
      if (S.caseFilter !== 'all' && c.domain !== S.caseFilter) return false;
      if (q) {
        const blob = [c.title, c.industry, c.domain, c.summary, (c.tags || []).join(' ')].join(' ').toLowerCase();
        if (blob.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function caseCards() {
    const list = filteredCases();
    if (!list.length) return U.empty('没有匹配的案例', '换一个业务域或关键词试试。', 'library');
    return list.map((c) => {
      const starred = S.starredCases.indexOf(c.id) >= 0;
      return '<article class="case-card" data-action="case-open" data-id="' + c.id + '" tabindex="0" role="button">' +
        '<div class="case-card-top"><div class="case-tags">' + U.badge(c.domain, 'teal') + '<span class="tag">' + U.esc(c.industry) + '</span></div>' +
        '<button class="icon-btn case-star ' + (starred ? 'is-starred' : '') + '" data-action="case-star" data-id="' + c.id + '" aria-label="收藏案例">' + U.icon('star', 17) + '</button></div>' +
        '<h3>' + U.esc(c.title) + '</h3>' +
        '<p>' + U.esc(c.summary) + '</p>' +
        '<div class="case-metric"><b>' + U.esc(c.result.value) + '</b><span>' + U.esc(c.result.label) + '</span></div>' +
        '<div class="case-foot"><span>' + c.year + ' · ' + U.esc(c.industry) + '</span><span>' + (S.starredCases.indexOf(c.id) >= 0 ? '已收藏' : '查看拆解') + ' ' + U.icon('arrow-right', 12) + '</span></div>' +
        '</article>';
    }).join('');
  }

  TB.views.refreshCases = function () {
    const box = document.getElementById('case-grid');
    const count = document.getElementById('case-count');
    if (box) box.innerHTML = caseCards();
    if (count) count.textContent = '共 ' + filteredCases().length + ' 个案例';
  };

  function caseDrawer(c) {
    const metrics = c.metrics.map((m) => (
      '<div class="metric-tile"><span class="stat-label">' + U.esc(m.label) + '</span><b>' + U.esc(m.to) + '</b><span>' + U.esc(m.from) + ' → ' + U.esc(m.delta) + '</span></div>'
    )).join('');
    const body =
      '<div class="case-tags" style="margin-bottom:14px">' + U.badge(c.domain, 'teal') + '<span class="tag">' + U.esc(c.industry) + '</span><span class="tag">' + c.year + '</span>' + (c.tags || []).map((t) => '<span class="tag">' + U.esc(t) + '</span>').join('') + '</div>' +
      '<div class="callout teal" style="margin-bottom:16px">' + U.icon('trend', 17) + '<div><strong>' + U.esc(c.result.value) + ' · ' + U.esc(c.result.label) + '</strong><br>' + U.esc(c.summary) + '</div></div>' +
      '<div class="section-title-sm">背景 <span class="mono">CONTEXT</span></div><p style="margin:0 0 14px;font-size:12px;line-height:1.7;color:var(--ink-3)">' + U.esc(c.background) + '</p>' +
      '<div class="section-title-sm">挑战 <span class="mono">CHALLENGE</span></div><ul class="bullet-list" style="margin-bottom:14px">' + c.challenge.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' +
      '<div class="section-title-sm">做法 <span class="mono">APPROACH</span></div><ol class="numbered-list" style="margin-bottom:16px">' + c.approach.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ol>' +
      '<div class="section-title-sm">成效 <span class="mono">RESULTS</span></div><div class="metric-tiles" style="margin-bottom:16px">' + metrics + '</div>' +
      '<div class="section-title-sm">可复用点 <span class="mono">REUSABLE</span></div><ul class="bullet-list" style="margin-bottom:14px">' + c.reusable.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' +
      '<div class="callout amber" style="margin-bottom:14px">' + U.icon('alert', 16) + '<div><strong>适用条件</strong><br>' + c.conditions.map((x) => '· ' + U.esc(x)).join('<br>') + '</div></div>' +
      '<div class="callout" style="margin-bottom:0">' + U.icon('shield', 16) + '<div><strong>风险提示</strong><br>' + c.risks.map((x) => '· ' + U.esc(x)).join('<br>') + '</div></div>';
    const starred = S.starredCases.indexOf(c.id) >= 0;
    U.drawer({
      title: c.title,
      sub: c.id + ' · ' + c.industry + ' · ' + c.year,
      body: body,
      wide: true,
      footer: '<button class="btn" data-action="case-star" data-id="' + c.id + '">' + U.icon('star', 15) + (starred ? '取消收藏' : '收藏案例') + '</button>' +
        '<button class="btn primary" data-action="case-copy" data-id="' + c.id + '">' + U.icon('copy', 15) + '复制案例摘要</button>'
    });
  }

  TB.views.cases = function () {
    const domains = Array.from(new Set(DB.cases.map((c) => c.domain)));
    const chips = '<button class="chip ' + (S.caseFilter === 'all' ? 'is-active' : '') + '" data-action="case-filter" data-value="all">全部</button>' +
      domains.map((d) => '<button class="chip ' + (S.caseFilter === d ? 'is-active' : '') + '" data-action="case-filter" data-value="' + U.esc(d) + '">' + U.esc(d) + '</button>').join('');

    return head('cases', '案例不是模板，是对条件的判断。',
      '把标杆拆成背景、挑战、做法、成效与适用条件；先判断条件是否成立，再决定是否复用。',
      '<button class="btn" data-action="cases-export">' + U.icon('download', 15) + '导出收藏</button>') +
      '<div class="stats-strip">' +
      '<div class="stat-tile"><span class="stat-label">案例总数</span><b>' + DB.cases.length + '<small>个</small></b><span class="sub">覆盖制造 ' + new Set(DB.cases.map((c) => c.domain)).size + ' 个业务域</span></div>' +
      '<div class="stat-tile"><span class="stat-label">我的收藏</span><b>' + S.starredCases.length + '<small>个</small></b><span class="sub">用于方案参考</span></div>' +
      '<div class="stat-tile"><span class="stat-label">覆盖行业</span><b>' + new Set(DB.cases.map((c) => c.industry)).size + '<small>类</small></b><span class="sub">离散 / 流程 / 电子 / 装备</span></div>' +
      '<div class="stat-tile"><span class="stat-label">最佳实践年份</span><b>2024–25</b><span class="sub">持续更新</span></div>' +
      '</div>' +
      '<section class="panel">' +
      '<div class="toolbar"><div class="search-input">' + U.icon('search', 15) + '<input class="input" data-case-search placeholder="搜索案例、行业、标签" value="' + U.esc(S.caseQuery) + '"></div>' +
      '<div class="chip-row">' + chips + '</div><span class="toolbar-count" id="case-count">共 ' + filteredCases().length + ' 个案例</span></div>' +
      '<div class="panel-body"><div class="case-grid" id="case-grid">' + caseCards() + '</div></div>' +
      '</section>';
  };

  /* ============================ 标杆对标 ============================ */
  TB.views.benchmark = function () {
    const profileKey = S.benchmarkProfile;
    const profile = DB.benchmark.profiles[profileKey] || DB.benchmark.profiles.lighthouse;
    const dims = DB.benchmark.dims;
    const avgGap = Math.round(dims.reduce((a, d) => a + Math.max(0, profile.values[d.key] - d.current), 0) / dims.length * 10) / 10;

    const series = [
      { name: '本企业当前', values: dims.map((d) => d.current), color: '#151a1f' },
      { name: profile.label, values: dims.map((d) => profile.values[d.key]), color: '#c94f27' },
      { name: '2027 目标', values: dims.map((d) => d.target), color: '#0f6b60' }
    ];
    const radar = TB.charts.radar({ axes: dims.map((d) => ({ key: d.key, name: d.name })), series: series });

    const legend = series.map((s) => '<span class="legend-item"><i style="background:' + s.color + '"></i>' + U.esc(s.name) + '</span>').join('');

    const rows = dims.map((d) => {
      const ref = profile.values[d.key];
      const gap = Math.round((ref - d.current) * 10) / 10;
      return '<tr class="bench-row ' + (S.benchmarkDim === d.key ? 'is-active' : '') + '" data-action="benchmark-select" data-dim="' + d.key + '">' +
        '<td class="strong">' + U.esc(d.name) + '</td>' +
        '<td><div class="level-cell"><span class="mono">' + d.current.toFixed(1) + '</span>' + U.bar(d.current * 20, 'ink') + '</div></td>' +
        '<td><span class="mono">' + ref.toFixed(1) + '</span> <span class="sub">' + U.esc(TB.compute.levelLabel(ref)) + '</span></td>' +
        '<td>' + (gap > 0 ? '<span class="gap-pos">-' + gap.toFixed(1) + '</span>' : '<span class="gap-zero">持平</span>') + '</td>' +
        '<td>' + U.badge(gap >= 1.5 ? '重点补齐' : gap >= 0.8 ? '稳步提升' : gap > 0 ? '小幅优化' : '保持领先', gap >= 1.5 ? 'red' : gap >= 0.8 ? 'amber' : 'green') + '</td>' +
        '</tr>';
    }).join('');

    const selected = dims.find((d) => d.key === S.benchmarkDim) || dims[1];
    const selRef = profile.values[selected.key];
    const selGap = Math.round((selRef - selected.current) * 10) / 10;
    const selectedNote = DB.benchmark.notes[selected.key] || '';

    const gaps = dims.map((d) => {
      const gap = Math.round((profile.values[d.key] - d.current) * 10) / 10;
      return { d: d, gap: gap, note: DB.benchmark.notes[d.key] };
    }).sort((a, b) => b.gap - a.gap).slice(0, 3);
    const gapCards = gaps.map((g) => (
      '<div class="gap-card"><div class="gap-head"><h4>' + U.esc(g.d.name) + '</h4><span class="gap-delta">差 ' + g.gap.toFixed(1) + ' 级</span></div>' +
      '<p>' + U.esc(g.note) + '</p></div>'
    )).join('');

    const profileButtons = Object.keys(DB.benchmark.profiles).map((k) => (
      '<button class="' + (k === profileKey ? 'is-active' : '') + '" data-action="benchmark-profile" data-profile="' + k + '">' + U.esc(DB.benchmark.profiles[k].label) + '</button>'
    )).join('');

    return head('benchmark', '先知道差在哪，再谈补什么。',
      '以智能制造能力成熟度（CMMM）为参照，看 6 个业务域的当前水平、行业位置与目标差距。',
      '<button class="btn" data-action="benchmark-copy">' + U.icon('copy', 15) + '复制对标结论</button>') +
      '<div class="callout" style="margin-bottom:16px">' + U.icon('info', 17) + '<div><strong>平均差距 ' + avgGap.toFixed(1) + ' 级</strong> · 对标口径：' + U.esc(profile.label) + '。成熟度分为 L1 规划、L2 规范、L3 集成、L4 优化、L5 引领；建议优先补齐“高业务影响 + 低成熟度”的短板。</div></div>' +
      '<div class="bench-layout">' +
      '<section class="panel"><div class="panel-head"><span class="panel-title">成熟度雷达</span><span class="panel-meta">CMMM / 6 DOMAINS</span><span class="panel-actions"><span class="profile-switch">' + profileButtons + '</span></span></div>' +
      '<div class="radar-wrap">' + radar + '</div><div class="radar-legend">' + legend + '</div>' +
      '<div class="panel-foot"><div class="callout ' + (selGap >= 1.5 ? 'rust' : selGap >= 0.8 ? 'amber' : 'teal') + '" style="margin:0">' + U.icon(selGap > 0 ? 'target' : 'check-circle', 17) +
      '<div><strong>' + U.esc(selected.name) + ' · 当前 ' + selected.current.toFixed(1) + ' → ' + U.esc(profile.label) + ' ' + selRef.toFixed(1) + '</strong><br>' + U.esc(selectedNote) + '</div></div></div>' +
      '</section>' +
      '<section class="panel"><div class="panel-head"><span class="panel-title">成熟度对标表</span><span class="panel-meta">GAP ANALYSIS</span></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>业务域</th><th>当前</th><th>对标</th><th>差距</th><th>判断</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="panel-foot"><span class="hint">点击任一业务域，查看差距解读与补齐方向。</span></div>' +
      '</section>' +
      '</div>' +
      U.sectionLabel('优先补齐 / TOP 3 GAPS') +
      '<div class="gap-list">' + gapCards + '</div>';
  };

  /* ---------- 访谈提纲 ---------- */
  const INTERVIEW = [
    { q: '您在这个业务里负责哪一段？最近一次处理是什么时候？', f: '判断是执行者还是决策者，并拿到一个具体场景。' },
    { q: '从触发到结束，中间经过哪些人、哪些系统？哪一步最耗时？', f: '让对方按顺序讲完，不打断；记录卡点与等待时间。' },
    { q: '如果只能改一个环节，您最想改哪里？为什么是它？', f: '逼出优先级；追问“改了之后谁会受益”。' },
    { q: '这个问题多久发生一次？每次损失多少时间、成本或质量？', f: '把“效率低”翻译成频率与量化损失。' },
    { q: '您觉得主要是流程、数据、系统，还是人的问题？', f: '不要接受“都有问题”；让对方排序。' },
    { q: '现在用什么办法绕过去？为什么不用系统？', f: '识别真实替代方案，判断系统是否真的被需要。' },
    { q: '如果解决了，哪个指标会变化？目标值是多少？', f: '对齐衡量口径与基线，避免上线后无法证明价值。' },
    { q: '谁会对这个结果负责？上线后谁推动使用？', f: '确认业务 Owner，而不是只有 IT 在推。' }
  ];

  function interviewGuide() {
    const items = INTERVIEW.map((x) => '<li>' + U.esc(x.q) + '<div class="hint" style="margin-top:3px">追问 / 记录：' + U.esc(x.f) + '</div></li>').join('');
    const body = '<div class="callout teal" style="margin-bottom:16px">' + U.icon('clock', 17) +
      '<div><strong>15–20 分钟 · 面向业务方与一线执行者</strong><br>先问事实，再问判断；一次只问一件事，避免诱导与双重问题。</div></div>' +
      '<ol class="numbered-list">' + items + '</ol>' +
      '<div class="callout amber" style="margin-top:16px">' + U.icon('alert', 16) +
      '<div><strong>常见踩坑</strong><br>“效率低”没有量化 → 继续追问频率与耗时；<br>“领导要的”没有业务 Owner → 先确认谁对结果负责。</div></div>';
    U.drawer({
      title: '需求澄清访谈提纲',
      sub: '制造业业务访谈 · 精简版 8 问',
      body: body,
      footer: '<button class="btn" data-action="close-overlay">关闭</button>' +
        '<button class="btn primary" data-action="demand-interview-copy">' + U.icon('copy', 15) + '复制提纲</button>'
    });
  }

  /* ---------- 暴露给 app.js 的打开函数 ---------- */
  TB.views.openInterviewGuide = interviewGuide;
  TB.views.interviewText = function () {
    return '需求澄清访谈提纲（15–20 分钟）\n\n' + INTERVIEW.map((x, i) => (i + 1) + '. ' + x.q + '\n   追问：' + x.f).join('\n\n');
  };

  TB.views.openDemand = function (id) {
    const d = S.demands.find((x) => x.id === id);
    if (d) demandDrawer(d);
  };
  TB.views.openAddDemand = addDemandModal;
  TB.views.openCase = function (id) {
    const c = DB.cases.find((x) => x.id === id);
    if (c) caseDrawer(c);
  };
})();
