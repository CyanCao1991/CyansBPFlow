/* ==========================================================================
   views-deliver.js — 落地路线图 / 项目作战室 / 价值跟踪
   ========================================================================== */
(function () {
  const U = TB.ui;
  const S = TB.state;
  const DB = TB.DB;

  function head(route, title, lede, actions) {
    const t = U.toolByRoute(route);
    return U.pageHead({ kick: t.code + ' / ' + t.stage + ' / ' + t.name, title: title, lede: lede, actions: actions });
  }

  /* ============================ 落地路线图 ============================ */
  TB.views.roadmap = function () {
    const points = DB.initiatives.map((i) => Object.assign({}, i, { quarter: S.quarterMap[i.id] || i.quarter }));
    const sel = points.find((p) => p.id === S.roadmapSelected) || points[0];
    const quad = sel.value >= 5.5 && sel.feasibility >= 5.5 ? { label: '速赢', tone: 'green' }
      : sel.value >= 5.5 ? { label: '战略投入', tone: 'rust' }
        : sel.feasibility >= 5.5 ? { label: '顺手做', tone: 'amber' } : { label: '暂缓', tone: 'neutral' };
    const rationale = sel.value >= 5.5 && sel.feasibility >= 5.5
      ? '价值与可行性都高，建议尽早启动，用 1–2 个迭代证明价值，再争取资源扩展。'
      : sel.value >= 5.5
        ? '业务价值高，但数据或系统基础不足；建议先补前置条件，拆成两阶段投入。'
        : sel.feasibility >= 5.5
          ? '落地容易但价值有限，可打包进其他项目顺带完成，不建议单独立项。'
          : '价值与可行性均不突出，建议暂缓，把资源留给更高优先级的议题。';

    const scatter = TB.charts.scatter(points, sel.id);
    const quarterButtons = ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => (
      '<button class="' + ((S.quarterMap[sel.id] || sel.quarter) === q ? 'is-active' : '') + '" data-action="road-quarter" data-id="' + sel.id + '" data-quarter="' + q + '">' + q + '</button>'
    )).join('');

    const board = ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
      const list = points.filter((p) => (S.quarterMap[p.id] || p.quarter) === q);
      const cards = list.length
        ? list.map((p) => '<article class="initiative-card ' + (p.id === sel.id ? 'is-active' : '') + '" data-action="road-select" data-id="' + p.id + '" role="button" tabindex="0">' +
          '<strong>' + U.esc(p.name) + '</strong>' +
          '<div class="ic-meta"><span>' + U.esc(p.domain) + '</span><span class="ic-val">V' + p.value + ' / F' + p.feasibility + '</span></div></article>').join('')
        : '<div class="empty" style="padding:18px 8px"><span>暂无排期</span></div>';
      return '<div class="quarter-col"><div class="quarter-head"><strong>2027 ' + q + '</strong><span>' + list.length + ' 项</span></div><div class="quarter-cards">' + cards + '</div></div>';
    }).join('');

    const legend = [
      { c: '#0f6b60', t: '速赢' }, { c: '#c94f27', t: '战略投入' }, { c: '#b97a12', t: '顺手做' }, { c: '#8b949e', t: '暂缓' }
    ].map((x) => '<span class="legend-item"><i style="background:' + x.c + '"></i>' + x.t + '</span>').join('');

    return head('roadmap', '先排价值，再排时间。',
      '用业务价值与可行性把议题放进四个象限，再按季度排期；避免“谁叫得响谁先做”。',
      '<button class="btn primary" data-action="road-auto">' + U.icon('zap', 15) + '自动排期</button>' +
      '<button class="btn" data-action="road-copy">' + U.icon('copy', 15) + '复制路线图</button>') +
      '<div class="roadmap-layout">' +
      '<section class="panel"><div class="panel-head"><span class="panel-title">价值 / 可行性矩阵</span><span class="panel-meta">' + points.length + ' INITIATIVES</span></div>' +
      '<div class="scatter-wrap">' + scatter + '</div><div class="scatter-legend">' + legend + '<span style="margin-left:auto;color:var(--muted-2);font-size:10px">点击气泡查看项目，气泡大小代表投入</span></div></section>' +
      '<aside class="panel road-detail"><div class="panel-head"><span class="panel-title">' + U.esc(sel.name) + '</span><span class="panel-meta">' + sel.id + '</span></div>' +
      '<div class="panel-body">' +
      '<div class="chip-row">' + U.badge(quad.label, quad.tone) + '<span class="tag">' + U.esc(sel.domain) + '</span><span class="tag">投入 ' + sel.effort + '</span></div>' +
      '<div class="score-grid"><div class="score-line"><span>业务价值</span>' + U.bar(sel.value * 10, 'rust') + '<b>' + sel.value + '</b></div>' +
      '<div class="score-line"><span>可行性</span>' + U.bar(sel.feasibility * 10, 'teal') + '<b>' + sel.feasibility + '</b></div></div>' +
      '<div class="detail-field"><span class="stat-label">预期收益</span><strong>' + U.esc(sel.benefit) + '</strong></div>' +
      '<div class="detail-field"><span class="stat-label">业务负责人</span><strong>' + U.esc(sel.owner) + '</strong></div>' +
      '<div class="detail-block"><span class="stat-label">排期建议</span><p>' + U.esc(rationale) + '</p></div>' +
      '<div class="detail-block"><span class="stat-label">调整季度</span><div class="quarter-switch">' + quarterButtons + '</div></div>' +
      '<button class="btn primary" data-action="road-to-solution" data-id="' + sel.id + '">' + U.icon('bulb', 15) + '带入方案画布</button>' +
      '</div></aside>' +
      '</div>' +
      U.sectionLabel('季度排期 / 2027 ROADMAP') +
      '<div class="quarter-board">' + board + '</div>';
  };

  /* ============================ 项目作战室 ============================ */
  TB.views.projects = function () {
    const isBoard = S.projectTab === 'board';
    const tabs = '<div class="tabs" style="margin-bottom:16px">' +
      '<button class="tab ' + (isBoard ? 'is-active' : '') + '" data-action="project-tab" data-tab="board">项目看板<span class="tab-count">' + S.projects.length + '</span></button>' +
      '<button class="tab ' + (!isBoard ? 'is-active' : '') + '" data-action="project-tab" data-tab="raid">RAID 台账<span class="tab-count">' + DB.raid.length + '</span></button>' +
      '</div>';

    let body = '';
    if (isBoard) {
      const cols = [
        { key: '待启动', tone: 'slate' }, { key: '进行中', tone: 'amber' }, { key: '待验收', tone: 'teal' }, { key: '已上线', tone: 'green' }
      ];
      body = '<div class="kanban">' + cols.map((col) => {
        const list = S.projects.filter((p) => p.status === col.key);
        const cards = list.length ? list.map((p) => (
          '<article class="project-card">' +
          '<div class="project-card-top"><h4 data-action="project-open" data-id="' + p.id + '" role="button" tabindex="0">' + U.esc(p.name) + '</h4>' + U.badge(p.priority, U.statusTone[p.priority]) + '</div>' +
          '<div class="pc-domain">' + U.esc(p.domain) + ' · ' + p.id + '</div>' +
          '<div class="pc-progress">' + U.bar(p.progress, p.risk === 'high' ? 'rust' : 'ink') + '<span class="mono">' + p.progress + '%</span></div>' +
          '<div class="pc-foot"><span class="risk-dot ' + (p.risk === 'high' ? 'high' : p.risk === 'mid' ? 'mid' : '') + '"><i></i>' + U.riskLabel(p.risk) + '</span><span>·</span><span>' + U.esc(p.due) + '</span>' + U.avatar(p.owner, true) + '</div>' +
          '<div class="pc-actions">' +
          '<button class="btn sm" data-action="project-move" data-id="' + p.id + '" data-dir="prev" ' + (col.key === '待启动' ? 'disabled' : '') + '>' + U.icon('arrow-left', 12) + '</button>' +
          '<button class="btn sm" data-action="project-move" data-id="' + p.id + '" data-dir="next" ' + (col.key === '已上线' ? 'disabled' : '') + '>' + (col.key === '待验收' ? '上线' : '推进') + U.icon('arrow-right', 12) + '</button>' +
          '</div></article>'
        )).join('') : '<div class="empty" style="padding:20px 8px"><span>暂无项目</span></div>';
        return '<div class="kanban-col"><div class="kanban-head tone-' + col.tone + '"><i></i><strong>' + col.key + '</strong><span>' + list.length + '</span></div><div class="kanban-cards">' + cards + '</div></div>';
      }).join('') + '</div>';
    } else {
      const types = ['全部', '风险', '假设', '问题', '依赖'];
      const chips = types.map((t) => '<button class="chip ' + ((t === '全部' && S.raidType === 'all') || S.raidType === t ? 'is-active' : '') + '" data-action="raid-filter" data-type="' + (t === '全部' ? 'all' : t) + '">' + t + '</button>').join('');
      const list = DB.raid.filter((r) => S.raidType === 'all' || r.type === S.raidType);
      const rows = list.map((r) => {
        const status = (S.raidStatus && S.raidStatus[r.id]) || r.status;
        return '<tr><td class="num">' + U.esc(r.id) + '</td><td>' + U.badge(r.type, U.statusTone[r.type]) + '</td><td class="strong">' + U.esc(r.title) + '</td>' +
          '<td>' + U.esc(r.owner) + '</td><td><span class="severity sev-' + r.severity + '"><i></i>' + (r.severity === 'high' ? '高' : r.severity === 'mid' ? '中' : '低') + '</span></td>' +
          '<td class="num">' + U.esc(r.due) + '</td><td><span class="sub">' + U.esc(status) + '</span></td>' +
          '<td><button class="btn sm" data-action="raid-toggle" data-id="' + r.id + '">' + (status === '已关闭' ? '重开' : '关闭') + '</button></td></tr>';
      }).join('');
      body = '<section class="panel"><div class="toolbar"><div class="chip-row">' + chips + '</div><span class="toolbar-count">共 ' + list.length + ' 项</span></div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>编号</th><th>类型</th><th>事项</th><th>责任人</th><th>严重度</th><th>截止</th><th>状态</th><th>操作</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
    }

    return head('projects', '项目不是进度条，是风险与决策的集合。',
      '用看板推进项目状态，用 RAID 台账盯住风险、假设、问题与依赖；每周只更新变化，不重写全部。',
      '<button class="btn primary" data-action="open-add-project">' + U.icon('plus', 16) + '新建项目</button>' +
      '<button class="btn" data-action="projects-copy">' + U.icon('copy', 15) + '复制周报</button>') +
      tabs + body;
  };

  /* ============================ 价值跟踪 ============================ */
  function kpiActual(k, period) {
    return period === 'quarter' ? k.actualQuarter : k.actualYear;
  }
  function kpiTrend(k, period) {
    return period === 'quarter' ? k.trendQuarter : k.trendYear;
  }
  function kpiProgress(k, period) {
    const actual = kpiActual(k, period);
    const ratio = k.better === 'up' ? actual / k.target : k.target / actual;
    return Math.max(0, Math.min(110, Math.round(ratio * 100)));
  }
  function kpiStatus(k, period) {
    const p = kpiProgress(k, period);
    if (p >= 100) return { label: '已达成', tone: 'green', color: '#2f7d5a' };
    if (p >= 90) return { label: '在轨', tone: 'teal', color: '#0f6b60' };
    return { label: '滞后', tone: 'rust', color: '#c94f27' };
  }

  TB.views.value = function () {
    const period = S.valuePeriod;
    const periodButtons = '<span class="profile-switch">' +
      '<button class="' + (period === 'year' ? 'is-active' : '') + '" data-action="value-period" data-period="year">年度</button>' +
      '<button class="' + (period === 'quarter' ? 'is-active' : '') + '" data-action="value-period" data-period="quarter">本季度</button></span>';

    const cards = DB.valueKpis.map((k) => {
      const actual = kpiActual(k, period);
      const progress = kpiProgress(k, period);
      const status = kpiStatus(k, period);
      const delta = Math.round((actual - k.baseline) * 100) / 100;
      return '<article class="value-card" data-action="kpi-open" data-id="' + k.id + '" role="button" tabindex="0">' +
        '<div class="value-top"><div><strong>' + U.esc(k.name) + '</strong><span>' + U.esc(k.owner) + ' · ' + U.esc(k.project) + '</span></div>' + U.badge(status.label, status.tone) + '</div>' +
        '<div class="value-num"><b>' + actual + '</b><span>' + U.esc(k.unit) + '</span></div>' +
        TB.charts.sparkline(kpiTrend(k, period), { color: status.color, w: 220, h: 34 }) +
        '<div class="value-foot"><span class="stat-label">基线 ' + k.baseline + ' · 目标 ' + k.target + '</span><span class="mono" style="font-size:10px;color:' + status.color + '">' + (k.better === 'up' ? '+' : '') + delta + '</span></div>' +
        U.bar(progress, status.tone === 'green' ? 'green' : status.tone === 'teal' ? 'teal' : 'rust') +
        '</article>';
    }).join('');

    const benefitBars = DB.benefits.map((b) => (
      '<div class="benefit-row ' + b.tone + '"><span>' + U.esc(b.label) + '</span>' + U.bar(Math.round(b.actual / b.plan * 100), b.tone) + '<b>' + b.actual + '万</b></div>'
    )).join('');
    const planTotal = DB.benefits.reduce((a, b) => a + b.plan, 0);
    const actualTotal = DB.benefits.reduce((a, b) => a + b.actual, 0);

    const adoption = DB.adoption.map((a) => (
      '<div class="adoption-row"><div class="adoption-main"><strong>' + U.esc(a.label) + '</strong>' + U.bar(a.value, a.value >= 70 ? 'teal' : a.value >= 50 ? 'amber' : 'rust') + '</div><span class="mono">' + a.value + '%</span></div>'
    )).join('');

    const insights = DB.insights.map((i) => (
      '<div class="insight-card ' + i.tone + '"><span class="stat-label">' + U.esc(i.label) + '</span><strong>' + U.esc(i.title) + '</strong><p>' + U.esc(i.text) + '</p></div>'
    )).join('');

    return head('value', '上线只是开始，价值要能被证明。',
      '用基线、目标与实际三段式跟踪价值兑现；同时看采用率与业务口径，避免系统上线但没人用。',
      periodButtons +
      '<button class="btn" data-action="value-export">' + U.icon('copy', 15) + '复制价值复盘</button>') +
      '<section class="panel"><div class="panel-head"><span class="panel-title">核心价值指标</span><span class="panel-meta">' + (period === 'year' ? '2026 YEAR TO DATE' : '2026 Q4') + '</span><span class="panel-actions"><span class="tag">数据截至 2026-12-05</span></span></div>' +
      '<div class="panel-body"><div class="value-grid">' + cards + '</div></div></section>' +
      '<div class="grid-2" style="margin-top:16px">' +
      '<section class="panel">' + U.panelHead('收益构成', 'BENEFIT REALIZATION', '<span class="panel-meta">单位：万元</span>') + '<div class="panel-body">' +
      '<div class="benefit-list">' + benefitBars + '</div>' +
      '<div class="benefit-total"><span>已兑现 / 年度计划</span><b>' + actualTotal + ' / ' + planTotal + ' 万</b></div>' +
      '<p class="hint" style="margin:10px 0 0">口径：降本含采购与库存，增效含交付与工时，质量含返工与索赔，风险合规含审计与碳排。</p>' +
      '</div></section>' +
      '<section class="panel">' + U.panelHead('系统采用率', 'ADOPTION') + '<div>' + adoption + '</div>' +
      '<div class="panel-foot"><span class="hint">采用率低于 50% 的项目，优先复盘流程适配与培训，而不是继续加功能。</span></div></section>' +
      '</div>' +
      U.sectionLabel('价值复盘 / INSIGHTS') +
      '<div class="insight-grid">' + insights + '</div>';
  };

  /* ---------- 暴露给 app.js 的打开函数 ---------- */
  TB.views.openKpi = function (id) {
    const k = DB.valueKpis.find((x) => x.id === id);
    if (!k) return;
    const period = S.valuePeriod;
    const actual = kpiActual(k, period);
    const progress = kpiProgress(k, period);
    const status = kpiStatus(k, period);
    const gap = k.better === 'up' ? Math.max(0, k.target - actual) : Math.max(0, actual - k.target);
    const gapText = Math.round(gap * 100) / 100;
    const body = '<div class="value-top" style="margin-bottom:10px"><div><strong style="font-size:14px">' + U.esc(k.name) + '</strong><span>' + U.esc(k.owner) + ' · ' + U.esc(k.project) + '</span></div>' + U.badge(status.label, status.tone) + '</div>' +
      '<div class="metric-tiles" style="margin-bottom:14px">' +
      '<div class="metric-tile"><span class="stat-label">基线</span><b>' + k.baseline + '</b><span>' + U.esc(k.unit) + '</span></div>' +
      '<div class="metric-tile"><span class="stat-label">当前</span><b>' + actual + '</b><span>' + U.esc(k.unit) + '</span></div>' +
      '<div class="metric-tile"><span class="stat-label">目标</span><b>' + k.target + '</b><span>' + U.esc(k.unit) + '</span></div>' +
      '</div>' +
      '<div class="detail-block"><span class="stat-label">趋势</span>' + TB.charts.sparkline(kpiTrend(k, period), { color: status.color, w: 420, h: 70 }) + '</div>' +
      '<div class="detail-block"><span class="stat-label">目标进度</span>' + U.bar(progress, status.tone === 'green' ? 'green' : status.tone === 'teal' ? 'teal' : 'rust', 'thick') + '<p style="margin-top:6px">目标达成度 ' + progress + '%，距目标还差 ' + gapText + ' ' + U.esc(k.unit) + '。</p></div>' +
      '<div class="callout ' + (status.tone === 'rust' ? 'amber' : 'teal') + '">' + U.icon(status.tone === 'rust' ? 'alert' : 'info', 17) + '<div><strong>' + (status.tone === 'rust' ? '需要关注' : '保持节奏') + '</strong><br>' +
      (status.tone === 'rust' ? '当前进度低于计划，建议复盘数据口径、流程适配与采用率，而非单纯追加功能。' : '当前进度符合预期，建议把有效做法沉淀为可复制模板，并关注后续采用率。') + '</div></div>';
    U.drawer({ title: '价值指标 · ' + k.name, sub: k.id + ' · ' + (period === 'year' ? '年度口径' : '本季度口径'), body: body, footer: '<button class="btn" data-action="close-overlay">关闭</button>' });
  };

  TB.views.openProject = function (id) {
    const p = S.projects.find((x) => x.id === id);
    if (!p) return;
    const body = '<div class="chip-row" style="margin-bottom:14px">' + U.badge(p.status, U.statusTone[p.status]) + U.badge(p.priority, U.statusTone[p.priority]) + '<span class="badge badge-' + U.statusTone[p.risk] + '">' + U.riskLabel(p.risk) + '</span><span class="tag">' + U.esc(p.domain) + '</span></div>' +
      '<div class="metric-tiles" style="margin-bottom:14px">' +
      '<div class="metric-tile"><span class="stat-label">进度</span><b>' + p.progress + '%</b><span>计划 vs 实际</span></div>' +
      '<div class="metric-tile"><span class="stat-label">健康分</span><b>' + p.health + '</b><span>低于 70 需干预</span></div>' +
      '<div class="metric-tile"><span class="stat-label">交付日期</span><b style="font-size:14px">' + U.esc(p.due) + '</b><span>当前承诺</span></div>' +
      '</div>' +
      '<div class="detail-grid">' +
      '<div class="detail-field"><span class="stat-label">项目负责人</span><strong>' + U.esc(p.owner) + '</strong></div>' +
      '<div class="detail-field"><span class="stat-label">项目编号</span><strong>' + p.id + '</strong></div>' +
      '<div class="detail-field" style="grid-column:1/-1"><span class="stat-label">进度</span>' + U.bar(p.progress, p.risk === 'high' ? 'rust' : 'ink', 'thick') + '</div>' +
      '</div>' +
      '<div class="section-title-sm" style="margin-top:16px">相关 RAID <span class="mono">TOP RISKS</span></div>' +
      '<ul class="bullet-list">' + DB.raid.slice(0, 3).map((r) => '<li>' + U.esc(r.type) + ' · ' + U.esc(r.title) + '（' + U.esc(r.owner) + '）</li>').join('') + '</ul>';
    U.drawer({ title: p.name, sub: p.id + ' · ' + p.domain + ' · ' + p.owner, body: body, footer: '<button class="btn" data-action="close-overlay">关闭</button><button class="btn primary" data-action="go-route" data-route="roadmap">查看路线图</button>' });
  };

  TB.views.openAddProject = function () {
    const body = '<form id="project-form" class="stack" onsubmit="return false">' +
      '<div class="field"><label>项目名称 <span class="req">*</span></label><input class="input" name="name" placeholder="例如：质量追溯与 SPC 二期"></div>' +
      '<div class="field-row"><div class="field"><label>业务域</label><select class="select" name="domain">' + ['计划管理', '生产执行', '质量管理', '供应链', '设备管理', '数据治理', '能源管理'].map((x) => '<option>' + x + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>负责人</label><input class="input" name="owner" placeholder="姓名"></div></div>' +
      '<div class="field-row"><div class="field"><label>优先级</label><select class="select" name="priority"><option>P1</option><option>P0</option><option>P2</option><option>P3</option></select></div>' +
      '<div class="field"><label>风险等级</label><select class="select" name="risk"><option value="low">低风险</option><option value="mid" selected>中风险</option><option value="high">高风险</option></select></div></div>' +
      '<div class="field-row"><div class="field"><label>计划交付</label><input class="input" name="due" type="date" value="2027-06-30"></div>' +
      '<div class="field"><label>初始状态</label><select class="select" name="status"><option>待启动</option><option>进行中</option><option>待验收</option><option>已上线</option></select></div></div>' +
      '</form>';
    U.modal({
      title: '新建项目',
      sub: '先登记最小信息，后续在 RAID 台账中补充风险与依赖。',
      body: body,
      footer: '<button class="btn" data-action="close-overlay">取消</button><button class="btn primary" data-action="submit-project">' + U.icon('check', 15) + '创建项目</button>'
    });
  };
})();
