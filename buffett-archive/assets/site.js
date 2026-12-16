/* 巴菲特档案馆 — interactions */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- toast ---------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }

  /* ---------- nav ---------- */
  var toggle = $(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var nav = $(".nav");
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------- reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- reader ---------- */
  var article = $(".prose-en");
  if (article) {
    var year = article.getAttribute("data-year");

    /* paragraph numbers + citations */
    $$("p", article).forEach(function (p, i) {
      p.id = "p" + (i + 1);
      var btn = document.createElement("button");
      btn.className = "pn";
      btn.type = "button";
      btn.textContent = "¶" + (i + 1);
      btn.title = "复制引用";
      btn.addEventListener("click", function () {
        var cite = "Buffett, " + year + " Letter to Berkshire Hathaway Shareholders, ¶" + (i + 1);
        var done = function () { toast("已复制引用：" + cite); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cite).then(done, function () { toast(cite); });
        } else {
          toast(cite);
        }
      });
      p.insertBefore(btn, p.firstChild);
    });

    /* progress */
    var bar = $(".progress");
    if (bar) {
      var onScroll = function () {
        var rect = article.getBoundingClientRect();
        var total = rect.height - window.innerHeight;
        var done = Math.min(1, Math.max(0, (-rect.top + 120) / (total > 0 ? total : 1)));
        bar.style.width = (done * 100).toFixed(1) + "%";
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    /* font size */
    var saved = localStorage.getItem("bf-read-size");
    if (saved) article.style.setProperty("--read-size", saved + "px");
    $$(".tool[data-size]").forEach(function (b) {
      b.addEventListener("click", function () {
        var cur = parseInt(getComputedStyle(article).fontSize, 10) || 18;
        var next = Math.min(23, Math.max(15, cur + parseInt(b.getAttribute("data-size"), 10)));
        article.style.setProperty("--read-size", next + "px");
        localStorage.setItem("bf-read-size", next);
        toast("正文字号 " + next + "px");
      });
    });

    /* key only */
    var keyBtn = $(".tool[data-key-only]");
    if (keyBtn) {
      keyBtn.addEventListener("click", function () {
        var on = document.body.classList.toggle("hide-nonkey");
        keyBtn.classList.toggle("on", on);
        keyBtn.textContent = on ? "显示全文" : "只看关键句";
      });
    }

    /* hash */
    if (location.hash && /^#p\d+$/.test(location.hash)) {
      var target = $(location.hash);
      if (target) setTimeout(function () { target.scrollIntoView({ block: "center" }); }, 120);
    }
  }

  /* ---------- letters page ---------- */
  var list = $("#letter-list");
  if (list) {
    var rows = $$(".letter-row", list);
    var chips = $$(".chip[data-filter]");
    var input = $("#search-input");
    var results = $("#search-results");
    var empty = $("#empty-state");
    var activeDecade = "all";
    var activeTag = "all";
    var indexLoaded = false;
    var pendingQuery = "";
    var loading = false;

    var SYN = [
      [["护城河", "城墙", "壁垒"], ["moat", "franchise"]],
      [["浮存金", "浮存"], ["float"]],
      [["能力圈"], ["circle of competence"]],
      [["安全边际"], ["margin of safety"]],
      [["市场先生"], ["Mr. Market"]],
      [["内在价值"], ["intrinsic value"]],
      [["资本配置", "资产配置"], ["capital allocation"]],
      [["回购", "股票回购"], ["repurchase"]],
      [["保险"], ["insurance", "underwriting"]],
      [["承保"], ["underwriting"]],
      [["错误", "失误", "认错"], ["mistake", "error"]],
      [["风险"], ["risk"]],
      [["分红", "股息"], ["dividend"]],
      [["收购", "并购"], ["acquisition", "purchase"]],
      [["通胀", "通货膨胀"], ["inflation"]],
      [["税"], ["tax"]],
      [["铁路"], ["railroad", "BNSF"]],
      [["能源", "公用事业"], ["energy", "utility"]],
      [["苹果"], ["Apple"]],
      [["可口可乐"], ["Coca-Cola"]],
      [["运通", "美国运通"], ["American Express"]],
      [["芒格"], ["Munger"]],
      [["继任", "接班", "交接"], ["successor", "Greg", "Abel"]],
      [["衍生品"], ["derivative"]],
      [["投机"], ["speculation"]],
      [["复利"], ["compound"]],
      [["股东", "合伙人"], ["shareholder", "partner"]]
    ];

    function synExpand(q) {
      var out = [q];
      SYN.forEach(function (pair) {
        if (pair[0].some(function (w) { return q.indexOf(w) >= 0; })) {
          pair[1].forEach(function (w) { if (out.indexOf(w) < 0) out.push(w); });
        }
      });
      return out;
    }

    function loadIndex(cb) {
      if (indexLoaded) { cb(); return; }
      if (loading) return;
      loading = true;
      var s = document.createElement("script");
      s.src = "data/search.js";
      s.onload = function () { indexLoaded = true; loading = false; cb(); };
      s.onerror = function () { loading = false; toast("检索索引加载失败，请通过本地服务器打开"); };
      document.head.appendChild(s);
    }

    function esc(s) {
      return s.replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    }

    function mark(text, terms) {
      var safe = esc(text);
      terms.forEach(function (t) {
        if (!t || t.length < 2) return;
        var re = new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
        safe = safe.replace(re, "<mark>$1</mark>");
      });
      return safe;
    }

    function decadeOf(y) {
      if (y <= 1989) return "1977-1989";
      if (y <= 1999) return "1990-1999";
      if (y <= 2009) return "2000-2009";
      if (y <= 2019) return "2010-2019";
      return "2020-2025";
    }

    function applyFilter() {
      var q = (input.value || "").trim();
      if (q) { runSearch(q); return; }
      results.hidden = true;
      list.hidden = false;
      var shown = 0;
      rows.forEach(function (r) {
        var d = decadeOf(parseInt(r.getAttribute("data-year"), 10));
        var tags = r.getAttribute("data-tags") || "";
        var okD = activeDecade === "all" || d === activeDecade;
        var okT = activeTag === "all" || tags.indexOf(activeTag) >= 0;
        var ok = okD && okT;
        r.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
      empty.textContent = "该筛选条件下没有信件。";
    }

    function runSearch(q) {
      list.hidden = true;
      results.hidden = false;
      pendingQuery = q;
      var terms = synExpand(q);
      var enTerms = terms.filter(function (t) { return /[a-zA-Z]/.test(t); });
      var html = "";

      /* 年份直达 */
      if (/^\d{4}$/.test(q)) {
        var hitYear = rows.filter(function (r) { return r.getAttribute("data-year") === q; });
        if (hitYear.length) {
          var ry = hitYear[0];
          results.innerHTML = '<div class="results-head"><span>年份直达</span><span>按 Enter 打开</span></div>' +
            '<a class="result" href="letters/' + q + '.html"><div class="r-top"><b>' + q + '</b><span>致股东信</span></div>' +
            '<div class="r-text">' + esc(ry.querySelector("p").textContent) + '</div></a>';
          return;
        }
      }

      /* A. 中文导读 / 标签匹配 */
      var metaHits = rows.filter(function (r) {
        var hay = (r.getAttribute("data-text") || "") + " " + (r.getAttribute("data-tags") || "");
        return hay.toLowerCase().indexOf(q.toLowerCase()) >= 0;
      });
      if (metaHits.length) {
        html += '<div class="results-head"><span>信件导读匹配 · ' + metaHits.length + " 封</span><span>点击年份进入全文</span></div>";
        metaHits.forEach(function (r) {
          var y = r.getAttribute("data-year");
          var t = r.querySelector("h3").textContent;
          var p = r.querySelector("p").textContent;
          html += '<a class="result" href="letters/' + y + '.html">' +
            '<div class="r-top"><b>' + y + "</b><span>" + esc(t) + "</span></div>" +
            '<div class="r-zh">' + esc(p) + "</div></a>";
        });
      }

      /* B. 原文段落匹配 */
      var body = "";
      var count = 0;
      if (indexLoaded && window.BF_TEXT && enTerms.length) {
        var years = Object.keys(window.BF_TEXT).sort();
        for (var yi = 0; yi < years.length; yi++) {
          var y = years[yi];
          var paras = window.BF_TEXT[y];
          if (!paras) continue;
          for (var pi = 0; pi < paras.length; pi++) {
            var p = paras[pi];
            var low = p.toLowerCase();
            var hit = enTerms.every(function (t) { return low.indexOf(t.toLowerCase()) >= 0; });
            if (!hit) continue;
            count++;
            if (count > 40) break;
            var snip = p;
            if (snip.length > 420) {
              var at = low.indexOf(enTerms[0].toLowerCase());
              var start = Math.max(0, at - 180);
              snip = (start > 0 ? "…" : "") + snip.slice(start, start + 420) + "…";
            }
            body += '<a class="result" href="letters/' + y + '.html#p' + (pi + 1) + '">' +
              '<div class="r-top"><b>' + y + "</b><span>¶" + (pi + 1) + "</span><span>" +
              esc(enTerms.join(" + ")) + "</span></div>" +
              '<div class="r-text">' + mark(snip, enTerms) + "</div></a>";
          }
          if (count > 40) break;
        }
      }

      if (body) {
        html += '<div class="results-head"><span>原文段落匹配 · ' + (count > 40 ? "40+" : count) + " 处</span><span>段落编号可复制引用</span></div>" + body;
      } else if (indexLoaded && enTerms.length) {
        html += '<div class="results-head"><span>原文段落匹配 · 0 处</span><span></span></div>';
      }

      if (!html) {
        html = '<div class="empty">没有找到与「' + esc(q) + "」相关的内容。试试：护城河、浮存金、margin of safety、float。</div>";
      }
      results.innerHTML = html;
    }

    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        var type = c.getAttribute("data-type");
        var val = c.getAttribute("data-filter");
        if (type === "decade") {
          activeDecade = val;
          chips.filter(function (x) { return x.getAttribute("data-type") === "decade"; })
            .forEach(function (x) { x.classList.toggle("active", x === c); });
        } else {
          activeTag = val;
          chips.filter(function (x) { return x.getAttribute("data-type") === "tag"; })
            .forEach(function (x) { x.classList.toggle("active", x === c); });
        }
        input.value = "";
        applyFilter();
      });
    });

    var timer;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      var q = input.value.trim();
      if (!q) { applyFilter(); return; }
      results.hidden = false;
      list.hidden = true;
      results.innerHTML = '<div class="results-head"><span>正在检索…</span><span></span></div>';
      timer = setTimeout(function () {
        var en = synExpand(q).filter(function (t) { return /[a-zA-Z]/.test(t); });
        if (en.length) loadIndex(function () { runSearch(q); });
        else runSearch(q);
      }, 220);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement !== input) {
        e.preventDefault();
        input.focus();
      }
      if (e.key === "Escape" && document.activeElement === input) {
        input.value = "";
        applyFilter();
        input.blur();
      }
    });

    applyFilter();
  }
})();
