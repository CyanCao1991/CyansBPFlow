/* ==========================================================================
   views-design.js — 业务能力地图 / 业务模型画布 / 解决方案画布 / 方案评审台
   ========================================================================== */
(function () {
  const U = TB.ui;
  const S = TB.state;
  const DB = TB.DB;

  function head(route, title, lede, actions) {
    const t = U.toolByRoute(route);
    return U.pageHead({ kick: t.code + ' / ' + t.stage + ' / ' + t.name, title: title, lede: lede, actions: actions });
  }

  function dotClass(metric) {
    if (metric < 2) return 'm-l1';
    if (metric < 2.8) return 'm-l2';
    if (metric < 3.6) return 'm-l3';
    if (metric < 4.3) return 'm-l4';
    return 'm-l5';
  }

  /* ============================ 业务能力地图 ============================ */
  TB.views.capability = function () {
    const isMap = S.capTab === 'map';
    let sel = null, selDomain = null;
    DB.capabilities.forEach((dom) => dom.caps.forEach((c) => {
      if (c.id === S.capSelected) { sel = c; selDomain = dom; }
    }));
    if (!sel) {
      selDomain = DB.capabilities[1];
      sel = selDomain.caps[2];
    }
    const mode = S.capMode;
    const metricOf = (c) => (mode === 'maturity' ? c.maturity : c.value);

    const tabs = '<div class="tabs" style="margin-bottom:16px">' +
      '<button class="tab ' + (isMap ? 'is-active' : '') + '" data-action="cap-tab" data-tab="map">业务能力地图</button>' +
      '<button class="tab ' + (!isMap ? 'is-active' : '') + '" data-action="cap-tab" data-tab="process">端到端流程痛点</button>' +
      '</div>';

    const modeSwitch = '<span class="profile-switch">' +
      '<button class="' + (mode === 'maturity' ? 'is-active' : '') + '" data-action="cap-mode" data-mode="maturity">按成熟度</button>' +
      '<button class="' + (mode === 'value' ? 'is-active' : '') + '" data-action="cap-mode" data-mode="value">按业务价值</button>' +
      '</span>';

    let mapHtml = '';
    if (isMap) {
      const columns = DB.capabilities.map((dom) => {
        const chips = dom.caps.map((c) => {
          const m = metricOf(c);
          return '<button class="cap-chip ' + TB.compute.domainClass(m) + (S.capSelected === c.id ? ' is-active' : '') + '" data-action="cap-select" data-id="' + c.id + '">' +
            '<span class="cap-dot ' + dotClass(m) + '"></span><span class="cap-name">' + U.esc(c.name) + '</span>' +
            '<span class="mono" style="font-size:9px;color:var(--muted-2)">' + m.toFixed(1) + '</span></button>';
        }).join('');
        return '<div class="cap-domain"><div class="cap-domain-head">' + U.icon(dom.icon, 15) + '<strong>' + U.esc(dom.name) + '</strong><span>' + dom.caps.length + '</span></div>' +
          '<div class="cap-chips">' + chips + '</div></div>';
      }).join('');
      mapHtml = '<div class="cap-layout"><section class="panel"><div class="panel-head"><span class="panel-title">能力热力</span><span class="panel-meta">' + (mode === 'maturity' ? 'MATURITY HEATMAP' : 'VALUE HEATMAP') + '</span><span class="panel-actions">' + modeSwitch + '</span></div>' +
        '<div class="panel-body"><div class="cap-map">' + columns + '</div></div>' +
        '<div class="heat-legend"><span><i class="m-l1"></i>L1 规划</span><span><i class="m-l2"></i>L2 规范</span><span><i class="m-l3"></i>L3 集成</span><span><i class="m-l4"></i>L4 优化</span><span><i class="m-l5"></i>L5 引领</span><span style="margin-left:auto;color:var(--muted-2)">' + (mode === 'maturity' ? '数值为成熟度等级（1–5）' : '数值为业务价值评分（1–5）') + '</span></div>' +
        '</section>' + capDetail(sel, selDomain) + '</div>';
    } else {
      const steps = DB.process.map((p, i) => (
        '<button class="process-step ' + (S.processSelected === p.id ? 'is-active' : '') + '" data-action="process-select" data-id="' + p.id + '">' +
        '<span class="step-no">0' + (i + 1) + '</span><strong>' + U.esc(p.name) + '</strong><span class="step-meta">' + U.esc(p.cycle) + '</span>' +
        (p.severity === 'high' ? '<span class="pain-flag">' + U.icon('alert', 10) + '高痛</span>' : '') + '</button>'
      )).join('');
      const p = DB.process.find((x) => x.id === S.processSelected) || DB.process[3];
      mapHtml = '<section class="panel"><div class="panel-head"><span class="panel-title">订单到交付 · 端到端流程</span><span class="panel-meta">ORDER TO DELIVERY</span></div>' +
        '<div class="panel-body"><div class="process-track">' + steps + '</div></div></section>' +
        '<div class="grid-2" style="margin-top:16px">' +
        '<section class="panel">' + U.panelHead(p.name, 'STEP DETAIL') + '<div class="panel-body stack-sm">' +
        '<div class="priority-strip"><div><b>' + U.esc(p.cycle) + '</b><span>环节周期</span></div><div><b>' + U.esc(p.owner) + '</b><span>责任角色</span></div><div><b>' + U.esc(p.system) + '</b><span>支撑系统</span></div></div>' +
        '<div class="detail-block"><span class="stat-label">核心痛点</span><p>' + U.esc(p.pain) + '</p></div>' +
        '<div class="detail-block"><span class="stat-label">数字化机会</span><p>' + U.esc(p.opportunity) + '</p></div>' +
        '</div></section>' +
        '<section class="panel">' + U.panelHead('流程健康度', 'PROCESS HEALTH') + '<div class="panel-body stack-sm">' +
        '<div class="callout ' + (p.severity === 'high' ? 'rust' : 'amber') + '">' + U.icon('alert', 17) + '<div><strong>' + (p.severity === 'high' ? '高优先级改进点' : '中优先级改进点') + '</strong><br>' + U.esc(p.pain) + '</div></div>' +
        '<div class="detail-block"><span class="stat-label">建议切入点</span><p>' + U.esc(p.opportunity) + '</p></div>' +
        '<button class="btn primary" data-action="process-to-solution" data-id="' + p.id + '">' + U.icon('bulb', 15) + '带入方案画布</button>' +
        '</div></section></div>';
    }

    return head('capability', '先看清能力底座，再决定从哪里动刀。',
      '把业务域拆到 L2 能力，叠加成熟度、系统支撑与数字化机会；用流程视角校验痛点是否真的发生在端到端链路上。',
      '<button class="btn" data-action="cap-export">' + U.icon('copy', 15) + '导出能力清单</button>') +
      tabs + mapHtml;
  };

  function capDetail(c, dom) {
    const level = c.maturity;
    const dots = [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= Math.round(level) ? 'on' : '') + '"></i>').join('');
    return '<aside class="panel cap-detail"><div class="panel-head"><span class="panel-title">' + U.esc(c.name) + '</span><span class="panel-meta">' + U.esc(dom.name) + '</span></div>' +
      '<div class="panel-body">' +
      '<div class="priority-strip"><div><b>' + level.toFixed(1) + '</b><span>成熟度</span></div><div><b>' + c.value.toFixed(1) + '</b><span>业务价值</span></div><div><b>' + c.priority + '</b><span>优先级</span></div></div>' +
      '<div class="detail-block"><span class="stat-label">成熟度等级 · ' + U.esc(TB.compute.levelLabel(level)) + '</span><div class="maturity-scale">' + dots + '</div></div>' +
      '<div class="detail-block"><span class="stat-label">系统支撑</span><p>' + U.esc(c.systems) + '</p></div>' +
      '<div class="detail-block"><span class="stat-label">现状痛点</span><p>' + U.esc(c.pain) + '</p></div>' +
      '<div class="detail-block"><span class="stat-label">数字化机会</span><p>' + U.esc(c.opportunity) + '</p></div>' +
      '<button class="btn primary" data-action="cap-to-solution" data-id="' + c.id + '">' + U.icon('bulb', 15) + '带入方案画布</button>' +
      '</div></aside>';
  }

  /* ============================ 业务模型画布 ============================ */
  TB.views.model = function () {
    const blocks = DB.model.definitions.map((def) => (
      '<div class="bmc-block bmc-' + def.key + '">' +
      '<div class="bmc-head">' + U.icon(def.icon, 15) + '<div><strong>' + U.esc(def.title) + '</strong><span>' + U.esc(def.en) + '</span></div></div>' +
      '<div class="bmc-edit" contenteditable="true" spellcheck="false" data-model-block="' + def.key + '" data-placeholder="点击补充…">' + U.esc(S.modelBlocks[def.key] || '') + '</div>' +
      '</div>'
    )).join('');

    return head('model', '把业务模式说清楚，功能才不至于堆叠。',
      '九宫格不是画给领导看的：它逼你说清服务谁、提供什么价值、靠什么资源与伙伴、成本与收益如何成立。',
      '<button class="btn" data-action="model-draft" id="model-draft-btn">' + U.icon('bulb', 15) + 'AI 初稿</button>' +
      '<button class="btn" data-action="model-export">' + U.icon('copy', 15) + '复制全文</button>' +
      '<button class="btn ghost" data-action="model-reset">' + U.icon('refresh', 15) + '重置</button>') +
      '<div class="model-bar">' +
      '<span class="stat-label">业务域</span><select class="select" data-model-domain>' + DB.model.domains.map((d) => '<option' + (S.modelDomain === d ? ' selected' : '') + '>' + U.esc(d) + '</option>').join('') + '</select>' +
      '<span class="tag">画布版本 V0.9</span><span class="tag">最近更新 2026-12-05</span>' +
      '<span class="save-state" id="model-save-state"><span class="dot"></span>已自动保存</span>' +
      '</div>' +
      '<div class="bmc">' + blocks + '</div>' +
      '<div class="bmc-note"><span><b>自检 1</b> 价值主张能否一句话说清？</span><span><b>自检 2</b> 关键业务是否真的支撑价值主张？</span><span><b>自检 3</b> 成本结构是否与关键资源对应？</span><span style="margin-left:auto;color:var(--muted-2)">编辑内容自动保存在本地</span></div>';
  };

  /* ============================ 解决方案画布 ============================ */
  function solChips(arr) {
    if (!arr || !arr.length) return '<span class="bp-chip" style="color:var(--muted-2)">待补充</span>';
    return arr.map((x) => '<span class="bp-chip">' + U.esc(x) + '</span>').join('');
  }

  function solutionPreviewHtml() {
    const s = S.solution;
    return '<div class="blueprint">' +
      '<div class="bp-layer"><div class="bp-label"><span class="mono">BIZ</span><strong>业务场景</strong></div><div class="bp-chips">' + solChips(s.scenarios) + '</div></div>' +
      '<div class="bp-layer"><div class="bp-label"><span class="mono">APP</span><strong>应用能力</strong></div><div class="bp-chips">' + solChips(s.components) + '</div></div>' +
      '<div class="bp-layer"><div class="bp-label"><span class="mono">DATA</span><strong>数据集成</strong></div><div class="bp-chips">' + solChips(s.data) + '</div></div>' +
      '<div class="bp-layer"><div class="bp-label"><span class="mono">TECH</span><strong>技术底座</strong></div><div class="bp-chips">' + solChips(s.architecture) + '</div></div>' +
      '</div>' +
      '<div class="preview-doc">' +
      '<div class="preview-kicker"><span>SOLUTION ONE-PAGER</span><span>V0.9</span></div>' +
      '<h3>' + U.esc(s.name || '未命名方案') + '</h3>' +
      '<div class="preview-sub">' + U.esc(s.sponsor || '待补充业务发起人') + '</div>' +
      '<div class="preview-rule"></div>' +
      '<div class="preview-block"><span class="stat-label">业务目标</span><p>' + U.esc(s.goal || '待补充') + '</p></div>' +
      '<div class="preview-block"><span class="stat-label">预期收益</span><p>' + (s.benefits && s.benefits.length ? s.benefits.map(U.esc).join(' · ') : '待补充') + '</p></div>' +
      '<div class="preview-block"><span class="stat-label">关键风险</span><p>' + (s.risks && s.risks.length ? s.risks.map(U.esc).join(' · ') : '待补充') + '</p></div>' +
      '</div>';
  }

  TB.views.refreshSolution = function () {
    const box = document.getElementById('solution-preview-body');
    if (box) box.innerHTML = solutionPreviewHtml();
  };

  TB.views.solution = function () {
    const s = S.solution;
    const compLib = DB.solution.componentLibrary.map((c) => (
      '<button class="comp-chip ' + (s.components.indexOf(c) >= 0 ? 'is-active' : '') + '" data-action="toggle-component" data-comp="' + U.esc(c) + '">' + U.esc(c) + '</button>'
    )).join('');

    return head('solution', '一页纸讲清：为谁、解决什么、靠什么、怎么落地。',
      '从业务目标出发，串联关键场景、能力组件、数据集成与技术底座；输出可评审的方案蓝图与摘要。',
      '<button class="btn" data-action="solution-template">' + U.icon('refresh', 15) + '载入模板</button>' +
      '<button class="btn" data-action="solution-copy">' + U.icon('copy', 15) + '复制方案</button>' +
      '<button class="btn primary" data-action="solution-generate" id="solution-gen-btn">' + U.icon('file', 15) + '生成方案摘要</button>') +
      '<div class="solution-layout">' +
      '<section class="panel">' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('file', 15) + '<strong>方案基本信息</strong><span class="mono">BASIC</span></div>' +
      '<div class="field-row"><div class="field"><label>方案名称</label><input class="input" data-sol-field="name" value="' + U.esc(s.name) + '"></div>' +
      '<div class="field"><label>业务发起人</label><input class="input" data-sol-field="sponsor" value="' + U.esc(s.sponsor) + '"></div></div></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('target', 15) + '<strong>业务目标</strong><span class="mono">GOAL</span></div>' +
      '<textarea class="textarea" data-sol-field="goal" placeholder="尽量用基线 → 目标值描述">' + U.esc(s.goal) + '</textarea></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('workflow', 15) + '<strong>关键场景</strong><span class="mono">SCENARIOS · 每行一个</span></div>' +
      '<textarea class="textarea" data-sol-list="scenarios">' + U.esc((s.scenarios || []).join('\n')) + '</textarea></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('boxes', 15) + '<strong>能力组件</strong><span class="mono">CAPABILITIES</span></div>' +
      '<div class="component-lib">' + compLib + '</div></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('database', 15) + '<strong>数据与集成</strong><span class="mono">DATA · 每行一个</span></div>' +
      '<textarea class="textarea" data-sol-list="data">' + U.esc((s.data || []).join('\n')) + '</textarea></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('layers', 15) + '<strong>技术架构</strong><span class="mono">TECH · 每行一个</span></div>' +
      '<textarea class="textarea" data-sol-list="architecture">' + U.esc((s.architecture || []).join('\n')) + '</textarea></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('trend', 15) + '<strong>预期收益</strong><span class="mono">BENEFITS · 每行一个</span></div>' +
      '<textarea class="textarea" data-sol-list="benefits">' + U.esc((s.benefits || []).join('\n')) + '</textarea></div>' +
      '<div class="sol-section"><div class="sol-section-head">' + U.icon('shield', 15) + '<strong>关键风险</strong><span class="mono">RISKS · 每行一个</span></div>' +
      '<textarea class="textarea" data-sol-list="risks">' + U.esc((s.risks || []).join('\n')) + '</textarea></div>' +
      '</section>' +
      '<aside class="panel sol-preview"><div class="panel-head"><span class="panel-title">方案一页纸</span><span class="panel-meta">LIVE PREVIEW</span></div>' +
      '<div class="panel-body" id="solution-preview-body">' + solutionPreviewHtml() + '</div>' +
      '<div class="panel-foot" style="padding:0"><div style="padding:14px 16px;width:100%"><div class="section-title-sm">AI 方案摘要 <span class="mono">DRAFT</span></div>' +
      '<div id="solution-summary" class="summary-box">' +
      '<div class="hint">点击右上角「生成方案摘要」，把当前画布整理成可评审的摘要。</div>' +
      '</div></div></div></aside>' +
      '</div>';
  };

  /* ============================ 方案评审台 ============================ */
  function reviewGate(score) {
    return TB.compute.gateOf(score);
  }

  function resultPanelHtml() {
    const score = TB.compute.reviewScore(S.reviewScores);
    const gate = reviewGate(score);
    const rows = DB.reviewDims.map((d) => {
      const v = S.reviewScores[d.key] || 0;
      return '<div class="weight-row"><span>' + U.esc(d.name) + '</span><span id="wbar-' + d.key + '" style="width:64px;display:block">' + U.bar(v * 20, 'ink') + '</span><b id="wscore-' + d.key + '">' + v.toFixed(1) + '</b></div>';
    }).join('');
    return '<div class="panel-head"><span class="panel-title">评审结论</span><span class="panel-meta">GATE</span></div>' +
      '<div class="result-hero">' +
      '<div class="gauge" id="review-gauge" style="--pct:' + (score / 5 * 100) + '"><div class="gauge-inner"><b id="review-total">' + score.toFixed(1) + '</b><span>WEIGHTED / 5</span></div></div>' +
      '<div><span class="gate-badge gate-' + gate.tone + '" id="review-gate">' + gate.label + '</span></div>' +
      '<p class="hint" id="review-gate-desc" style="margin-top:8px">' + U.esc(gate.desc) + '</p>' +
      '</div>' +
      '<div class="weight-table">' + rows + '</div>' +
      '<div class="result-actions">' +
      '<button class="btn primary" data-action="review-submit" id="review-submit-btn">' + U.icon('send', 15) + '提交评审</button>' +
      '<button class="btn" data-action="review-save">' + U.icon('file', 15) + '保存草稿</button>' +
      '</div>';
  }

  TB.views.refreshReview = function () {
    const score = TB.compute.reviewScore(S.reviewScores);
    const gate = reviewGate(score);
    const total = document.getElementById('review-total');
    const gauge = document.getElementById('review-gauge');
    const gateEl = document.getElementById('review-gate');
    const descEl = document.getElementById('review-gate-desc');
    if (total) total.textContent = score.toFixed(1);
    if (gauge) gauge.style.setProperty('--pct', score / 5 * 100);
    if (gateEl) { gateEl.textContent = gate.label; gateEl.className = 'gate-badge gate-' + gate.tone; }
    if (descEl) descEl.textContent = gate.desc;
    DB.reviewDims.forEach((d) => {
      const v = S.reviewScores[d.key] || 0;
      const sc = document.getElementById('score-' + d.key);
      const ws = document.getElementById('wscore-' + d.key);
      const wb = document.getElementById('wbar-' + d.key);
      if (sc) sc.textContent = v.toFixed(1);
      if (ws) ws.textContent = v.toFixed(1);
      if (wb) wb.innerHTML = U.bar(v * 20, 'ink');
    });
  };

  TB.views.review = function () {
    const pid = S.reviewProjectId;
    const options = S.projects.map((p) => '<option value="' + p.id + '"' + (pid === p.id ? ' selected' : '') + '>' + U.esc(p.name) + ' · ' + p.id + '</option>').join('');
    const rows = DB.reviewDims.map((d) => {
      const v = S.reviewScores[d.key] || 0;
      return '<div class="review-row">' +
        '<div class="review-row-head"><strong>' + U.esc(d.name) + '</strong><span class="weight">权重 ' + d.weight + '%</span><b id="score-' + d.key + '">' + v.toFixed(1) + '</b></div>' +
        '<div class="review-hint">' + U.esc(d.hint) + '</div>' +
        '<div class="review-slider-row"><input type="range" min="1" max="5" step="1" value="' + v + '" data-review-dim="' + d.key + '" aria-label="' + U.esc(d.name) + '"><span class="mono" style="font-size:9px;color:var(--muted-2)">1—5</span></div>' +
        '<div class="slider-ticks"><span>1 不满足</span><span>3 基本满足</span><span>5 超出预期</span></div>' +
        '<div class="review-comment"><input class="input" data-review-comment="' + d.key + '" placeholder="评语与待补项（可选）" value="' + U.esc((S.reviewComments || {})[d.key] || '') + '"></div>' +
        '</div>';
    }).join('');

    const history = S.reviewHistory.map((r) => (
      '<tr><td class="num">' + U.esc(r.id) + '</td><td>' + U.esc(r.date) + '</td><td class="strong">' + U.esc(r.project) + '</td><td>' + U.esc(r.reviewer) + '</td>' +
      '<td><span class="mono">' + Number(r.score).toFixed(1) + '</span></td>' +
      '<td>' + U.badge(r.gate, r.gate === '通过' ? 'green' : r.gate === '有条件通过' ? 'amber' : 'red') + '</td>' +
      '<td><span class="sub">' + U.esc(r.status) + '</span></td></tr>'
    )).join('');

    return head('review', '评审不是打分，是一次带门禁的决策。',
      '六个维度加权评分：业务价值、方案完整性、落地可行性、架构合规、成本效益与风险可控；低于 3.3 分退回完善。',
      '<span class="badge badge-outline">评审口径 V2.3</span>') +
      '<div class="review-meta">' +
      '<span class="stat-label">评审方案</span><select class="select" data-review-project>' + options + '</select>' +
      '<span class="stat-label">评审人</span><input class="input" data-review-reviewer value="' + U.esc(S.reviewReviewer) + '" placeholder="评审人姓名">' +
      '<span class="tag">日期 2026-12-06</span><span class="tag">第 3 轮</span>' +
      '</div>' +
      '<div class="review-layout">' +
      '<section class="panel"><div class="panel-head"><span class="panel-title">评分明细</span><span class="panel-meta">请按证据评分，不按印象</span></div>' + rows + '</section>' +
      '<aside class="panel review-result" id="review-result">' + resultPanelHtml() + '</aside>' +
      '</div>' +
      U.sectionLabel('评审历史 / REVIEW LOG') +
      '<section class="panel"><div class="table-wrap"><table class="table"><thead><tr><th>编号</th><th>日期</th><th>方案</th><th>评审人</th><th>加权分</th><th>门禁结论</th><th>状态</th></tr></thead><tbody>' + history + '</tbody></table></div></section>';
  };
})();
