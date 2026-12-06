/* ==========================================================================
   charts.js — 轻量 SVG 图表（无依赖、离线可用）
   ========================================================================== */
window.TB = window.TB || {};

(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* 雷达图：axes [{key,name}]；series [{name, values:[], color}] */
  function radar(opts) {
    const axes = opts.axes || [];
    const series = opts.series || [];
    const W = 430, H = 372;
    const cx = W / 2, cy = H / 2 + 4, R = 124;
    const n = axes.length || 1;
    const point = (val, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const r = R * (Math.max(0, Math.min(5, val)) / 5);
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="成熟度雷达图">';
    for (let lv = 1; lv <= 5; lv++) {
      const pts = axes.map((a, i) => point(lv, i).join(',')).join(' ');
      s += '<polygon class="radar-grid' + (lv === 5 ? ' outer' : '') + '" points="' + pts + '"/>';
    }
    axes.forEach((ax, i) => {
      const p = point(5, i);
      s += '<line class="radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>';
      const lp = point(5.85, i);
      const anchor = lp[0] < cx - 14 ? 'end' : (lp[0] > cx + 14 ? 'start' : 'middle');
      const lx = Math.max(30, Math.min(W - 30, lp[0]));
      const ly = Math.max(16, Math.min(H - 8, lp[1]));
      s += '<text class="radar-label" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '">' + esc(ax.name) + '</text>';
    });
    series.forEach((ser) => {
      const pts = ser.values.map((v, i) => point(v, i).join(',')).join(' ');
      s += '<polygon class="radar-area" points="' + pts + '" style="fill:' + ser.color + ';stroke:' + ser.color + '"/>';
      ser.values.forEach((v, i) => {
        const p = point(v, i);
        s += '<circle class="radar-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6" style="fill:' + ser.color + '"/>';
      });
    });
    s += '</svg>';
    return s;
  }

  /* 迷你趋势线 */
  function sparkline(values, opts) {
    const o = opts || {};
    const w = o.w || 130, h = o.h || 34, pad = 3;
    const arr = (values && values.length) ? values : [0, 0];
    const min = Math.min.apply(null, arr);
    const max = Math.max.apply(null, arr);
    const span = (max - min) || 1;
    const step = (w - pad * 2) / Math.max(1, arr.length - 1);
    const pts = arr.map((v, i) => {
      const x = pad + i * step;
      const y = pad + (1 - (v - min) / span) * (h - pad * 2);
      return [x, y];
    });
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const last = pts[pts.length - 1];
    const color = o.color || '#151a1f';
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="line" d="' + d + '" style="stroke:' + color + '"/>' +
      '<circle class="last" cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="2.6" style="fill:' + color + '"/>' +
      '</svg>';
  }

  /* 价值 / 可行性散点矩阵 */
  function scatter(points, selectedId) {
    const W = 580, H = 440;
    const m = { l: 46, r: 22, t: 26, b: 46 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const x = (v) => m.l + ((v - 1) / 9) * pw;
    const y = (v) => m.t + (1 - (v - 1) / 9) * ph;
    const splitX = x(5.5), splitY = y(5.5);
    const colorOf = (p) => {
      if (p.value >= 5.5 && p.feasibility >= 5.5) return '#0f6b60';
      if (p.value >= 5.5) return '#c94f27';
      if (p.feasibility >= 5.5) return '#b97a12';
      return '#8b949e';
    };
    const radiusOf = (p) => (p.effort === 'L' ? 9 : p.effort === 'S' ? 6 : 7.5);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="价值与可行性矩阵">';
    s += '<rect class="quad-bg" x="' + m.l + '" y="' + m.t + '" width="' + (splitX - m.l) + '" height="' + (splitY - m.t) + '"/>';
    s += '<rect class="quad-bg alt" x="' + splitX + '" y="' + m.t + '" width="' + (W - m.r - splitX) + '" height="' + (splitY - m.t) + '"/>';
    s += '<rect class="quad-bg alt" x="' + m.l + '" y="' + splitY + '" width="' + (splitX - m.l) + '" height="' + (H - m.b - splitY) + '"/>';
    s += '<rect class="quad-bg" x="' + splitX + '" y="' + splitY + '" width="' + (W - m.r - splitX) + '" height="' + (H - m.b - splitY) + '"/>';
    for (let v = 1; v <= 10; v += 2) {
      s += '<line class="grid-line" x1="' + x(v) + '" y1="' + m.t + '" x2="' + x(v) + '" y2="' + (H - m.b) + '"/>';
      s += '<line class="grid-line" x1="' + m.l + '" y1="' + y(v) + '" x2="' + (W - m.r) + '" y2="' + y(v) + '"/>';
      s += '<text class="axis-tick" x="' + x(v) + '" y="' + (H - m.b + 15) + '" text-anchor="middle">' + v + '</text>';
      s += '<text class="axis-tick" x="' + (m.l - 10) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + '</text>';
    }
    s += '<line class="axis-line" x1="' + m.l + '" y1="' + (H - m.b) + '" x2="' + (W - m.r) + '" y2="' + (H - m.b) + '"/>';
    s += '<line class="axis-line" x1="' + m.l + '" y1="' + m.t + '" x2="' + m.l + '" y2="' + (H - m.b) + '"/>';
    s += '<line class="axis-line" x1="' + splitX + '" y1="' + m.t + '" x2="' + splitX + '" y2="' + (H - m.b) + '" stroke-dasharray="4 4"/>';
    s += '<line class="axis-line" x1="' + m.l + '" y1="' + splitY + '" x2="' + (W - m.r) + '" y2="' + splitY + '" stroke-dasharray="4 4"/>';
    s += '<text class="quad-label" x="' + (m.l + 10) + '" y="' + (m.t + 16) + '">战略投入 · 高价值低可行</text>';
    s += '<text class="quad-label" x="' + (W - m.r - 10) + '" y="' + (m.t + 16) + '" text-anchor="end">速赢 · 高价值高可行</text>';
    s += '<text class="quad-label" x="' + (m.l + 10) + '" y="' + (H - m.b - 9) + '">暂缓</text>';
    s += '<text class="quad-label" x="' + (W - m.r - 10) + '" y="' + (H - m.b - 9) + '" text-anchor="end">顺手做 · 低价值高可行</text>';
    s += '<text class="axis-label" x="' + (W / 2) + '" y="' + (H - 8) + '" text-anchor="middle">可行性 →</text>';
    s += '<text class="axis-label" transform="translate(14 ' + (H / 2) + ') rotate(-90)" text-anchor="middle">业务价值 →</text>';
    points.forEach((p) => {
      const cx = x(p.feasibility), cy = y(p.value), r = radiusOf(p);
      const c = colorOf(p);
      const sel = p.id === selectedId;
      s += '<g class="bubble' + (sel ? ' selected' : '') + '" data-action="road-select" data-id="' + p.id + '" tabindex="0" role="button" aria-label="' + esc(p.name) + '">';
      s += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r + '" fill="' + c + '" fill-opacity="' + (sel ? '.95' : '.72') + '" stroke="#fcfbf7" stroke-width="1.5"/>';
      s += '<text class="bubble-label" x="' + (cx + r + 4).toFixed(1) + '" y="' + (cy + 3).toFixed(1) + '">' + esc(p.id.replace('I-', '')) + '</text>';
      s += '<title>' + esc(p.name) + ' · 价值 ' + p.value + ' / 可行性 ' + p.feasibility + '</title>';
      s += '</g>';
    });
    s += '</svg>';
    return s;
  }

  TB.charts = { radar, sparkline, scatter };
})();
