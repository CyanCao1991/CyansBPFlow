/* ==========================================================================
   views-shared.js — UI 基元、弹层、Toast 与视图注册表
   ========================================================================== */
window.TB = window.TB || {};
TB.views = TB.views || {};

(function () {
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const icon = (name, size, cls) => '<svg class="icon ' + (cls || '') + '" width="' + (size || 18) + '" height="' + (size || 18) + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  const badge = (text, tone) => '<span class="badge badge-' + (tone || 'neutral') + '">' + esc(text) + '</span>';
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  const statusTone = {
    '待评估': 'neutral', '调研中': 'amber', '已立项': 'teal', '已关闭': 'outline',
    '待启动': 'neutral', '进行中': 'amber', '待验收': 'teal', '已上线': 'green',
    '价值需求': 'teal', '交差需求': 'amber', '合规需求': 'rust', '技术债': 'neutral',
    'P0': 'rust', 'P1': 'amber', 'P2': 'neutral', 'P3': 'outline',
    'low': 'green', 'mid': 'amber', 'high': 'red',
    '风险': 'red', '假设': 'amber', '问题': 'rust', '依赖': 'teal'
  };

  function riskLabel(risk) {
    return risk === 'high' ? '高风险' : risk === 'mid' ? '中风险' : '低风险';
  }

  function pageHead(opts) {
    return '<section class="page-head">' +
      '<div class="page-head-main">' +
      '<div class="kicker">' + esc(opts.kick) + '</div>' +
      '<h1>' + opts.title + '</h1>' +
      (opts.lede ? '<p class="lede">' + opts.lede + '</p>' : '') +
      '</div>' +
      (opts.actions ? '<div class="page-head-actions">' + opts.actions + '</div>' : '') +
      '</section>';
  }

  function panelHead(title, meta, actions) {
    return '<div class="panel-head">' +
      '<span class="panel-title">' + esc(title) + '</span>' +
      (meta ? '<span class="panel-meta">' + esc(meta) + '</span>' : '') +
      (actions ? '<span class="panel-actions">' + actions + '</span>' : '') +
      '</div>';
  }

  function empty(title, desc, iconName, actionHtml) {
    return '<div class="empty">' + icon(iconName || 'inbox', 26) +
      '<strong>' + esc(title) + '</strong>' +
      '<span>' + esc(desc) + '</span>' +
      (actionHtml || '') + '</div>';
  }

  function bar(pct, tone, cls) {
    const p = clamp(Number(pct) || 0, 0, 100);
    return '<div class="bar ' + (cls || '') + '"><div class="bar-fill ' + (tone || '') + '" style="width:' + p + '%"></div></div>';
  }

  function avatar(name, sm) {
    const ch = (name || '?').trim().charAt(0);
    return '<span class="avatar' + (sm ? ' sm' : '') + '">' + esc(ch) + '</span>';
  }

  function sectionLabel(text) {
    return '<div class="section-label">' + esc(text) + '</div>';
  }

  /* ---------- overlay ---------- */
  const root = () => document.getElementById('overlay-root');

  function openOverlay(html, drawerMode) {
    const el = root();
    el.innerHTML = '<div class="overlay' + (drawerMode ? ' drawer-mode' : '') + '" data-action="close-overlay">' + html + '</div>';
    document.body.classList.add('no-scroll');
  }

  function closeOverlay() {
    const el = root();
    if (el) el.innerHTML = '';
    document.body.classList.remove('no-scroll');
  }

  function modal(opts) {
    const size = opts.size ? ' ' + opts.size : '';
    openOverlay(
      '<div class="modal' + size + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
      '<div class="modal-head"><div><h3>' + esc(opts.title) + '</h3>' +
      (opts.sub ? '<div class="sub">' + esc(opts.sub) + '</div>' : '') +
      '</div><button class="icon-btn overlay-close" data-action="close-overlay" aria-label="关闭">' + icon('x', 18) + '</button></div>' +
      '<div class="modal-body">' + opts.body + '</div>' +
      (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
      '</div>', false
    );
  }

  function drawer(opts) {
    openOverlay(
      '<div class="drawer' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
      '<div class="drawer-head"><div><h3>' + esc(opts.title) + '</h3>' +
      (opts.sub ? '<div class="sub">' + opts.sub + '</div>' : '') +
      '</div><button class="icon-btn overlay-close" data-action="close-overlay" aria-label="关闭">' + icon('x', 18) + '</button></div>' +
      '<div class="drawer-body">' + opts.body + '</div>' +
      (opts.footer ? '<div class="drawer-foot">' + opts.footer + '</div>' : '') +
      '</div>', true
    );
  }

  /* ---------- toast ---------- */
  function toast(msg, tone, ms) {
    const host = document.getElementById('toast-root');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (tone || '');
    const ic = tone === 'success' ? 'check-circle' : tone === 'warn' ? 'alert' : 'info';
    el.innerHTML = icon(ic, 16) + '<span>' + esc(msg) + '</span>';
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'opacity .2s, transform .2s';
      setTimeout(() => el.remove(), 220);
    }, ms || 2600);
  }

  /* ---------- clipboard ---------- */
  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  async function copy(text) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (e) {
      ok = false;
    }
    if (!ok) ok = fallbackCopy(text);
    toast(ok ? '已复制到剪贴板' : '复制失败，请手动选择文本', ok ? 'success' : 'warn');
  }

  function toolByRoute(route) {
    return TB.TOOLS.find((t) => t.route === route) || TB.TOOLS[0];
  }

  TB.ui = {
    esc, icon, badge, clamp, statusTone, riskLabel, pageHead, panelHead, empty, bar, avatar,
    sectionLabel, modal, drawer, closeOverlay, toast, copy, toolByRoute
  };
})();
