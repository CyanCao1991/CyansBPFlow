'use strict';

const S = {
  records: [], rules: null, mapping: {}, fields: [], conn: null,
  base: {}, tokenSource: '', syncedAt: 0, syncIntervalSec: 300,
  month: '', view: 'today', editing: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const pad = (n) => String(n).padStart(2, '0');

/* ---------- 本地令牌：存浏览器，每次请求自动携带，不受部署重启影响 ---------- */
const TOKEN_KEY = 'attendance_feishu_token';
function getLocalToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
function setLocalToken(t) {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

function todayStr() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
function nowHM() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
const weekdayOf = (date) => new Date(`${date}T00:00:00+08:00`).getDay();
const monthOf = (date) => String(date).slice(0, 7);
function autoDayType(date) { const w = weekdayOf(date); return w === 0 || w === 6 ? '周末' : '法定工作日'; }
const toMin = (t, fb = 0) => { if (!t) return fb; const [h, m] = String(t).split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : fb; };
const minToHM = (m) => `${pad(Math.floor(m / 60))}:${pad(Math.round(m % 60))}`;
function fmtHours(minutes) { const h = minutes / 60; if (!minutes) return '0'; return Number.isInteger(h) ? String(h) : h.toFixed(2).replace(/0$/, ''); }
function timeOfMs(ms) { if (!ms) return '--:--'; const d = new Date(ms + 8 * 3600 * 1000); return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; }
function escapeHtml(str) { return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function computeOt(rec) {
  if (rec.overtimeHours != null) return { minutes: Math.round(rec.overtimeHours * 60), hours: rec.overtimeHours, fromTable: true };
  if (!rec.inTime || !rec.outTime) return null;
  const r = S.rules || {};
  let inMin = toMin(rec.inTime), outMin = toMin(rec.outTime);
  if (outMin <= inMin) outMin += 24 * 60;
  const type = rec.dayType || autoDayType(rec.date);
  const weekend = (r.weekendTypes || ['周末', '法定节假日']).includes(type);
  let minutes;
  if (!weekend) { minutes = Math.max(0, outMin - toMin(r.endTime, 17 * 60)); }
  else {
    minutes = Math.max(0, outMin - inMin);
    if (inMin <= toMin(r.lunchStart, 12 * 60) && outMin >= toMin(r.lunchEnd, 13 * 60)) minutes -= toMin(r.lunchEnd, 13 * 60) - toMin(r.lunchStart, 12 * 60);
  }
  const g = Number(r.minGranularity || 0);
  if (g > 0) minutes = Math.floor(minutes / g) * g;
  return { minutes, hours: Math.round((minutes / 60) * 100) / 100, fromTable: false, worked: outMin - inMin };
}

function workedMinutes(rec) {
  if (!rec.inTime || !rec.outTime) return null;
  let inMin = toMin(rec.inTime), outMin = toMin(rec.outTime);
  if (outMin <= inMin) outMin += 24 * 60;
  return outMin - inMin;
}

/* 错误文案优先取 connection.message；请求自动带上本地令牌 */
async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const tk = token || getLocalToken();
  if (tk) headers['X-Feishu-token'] = tk;
  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({ ok: false, message: '响应解析失败' }));
  if (!res.ok || json.ok === false) {
    const msg = json.connection?.message || json.message || `请求失败（${res.status}）`;
    throw new Error(msg);
  }
  return json;
}

function toast(msg, isErr) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast show${isErr ? ' err' : ''}`;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (el.className = 'toast'), 2600);
}

async function loadState() {
  try {
    const data = await api('/api/state');
    S.records = (data.records || []).filter((r) => r.date);
    S.rules = data.rules; S.mapping = data.mapping || {}; S.fields = data.fields || [];
    S.conn = data.connection || { ok: false, message: '未知状态' };
    S.base = data.base || {}; S.tokenSource = data.tokenSource || '';
    S.syncedAt = data.syncedAt || 0; S.syncIntervalSec = data.syncIntervalSec || 300;
    renderConn(); renderMonthSelect(); renderAll();
  } catch (err) {
    S.conn = { ok: false, message: err.message, tokenExpired: true };
    renderConn(); showBanner(err.message, true);
  }
}

function renderConn() {
  const pill = $('#connPill'), text = $('#connText');
  pill.className = `conn ${S.conn.ok ? 'ok' : 'bad'}`;
  text.textContent = S.conn.ok ? '已连接多维表格' : '连接异常';
  const note = $('#sideNote');
  if (S.conn.ok) {
    const mins = S.syncIntervalSec ? Math.round(S.syncIntervalSec / 60) : 5;
    note.textContent = `自动同步 · 更新于 ${timeOfMs(S.syncedAt)}（每 ${mins} 分钟）`;
  } else note.textContent = S.conn.message || '';
  const src = S.tokenSource ? `令牌来源：${S.tokenSource}` : '';
  const local = getLocalToken() ? ' · 本浏览器已存令牌' : '';
  $('#tokenSource').textContent = src + local;
  $('#baseLink').href = `https://alink-app.feishu.cn/base/${S.base.baseToken || ''}?table=${S.base.tableId || ''}`;
  if (S.conn.ok) hideBanner(); else showBanner(`无法连接：${S.conn.message}`, S.conn.tokenExpired);
}

function showBanner(msg, withTokenBtn) {
  const b = $('#banner');
  b.innerHTML = `<span>${escapeHtml(msg)}</span>` +
    (withTokenBtn ? ' <button id="bannerTokenBtn" class="btn primary sm" style="margin-left:10px">更新令牌</button>' : '') +
    (!withTokenBtn ? ' <span class="muted">请在「设置」中检查数据源与凭据。</span>' : '');
  b.classList.remove('hidden');
  if (withTokenBtn) $('#bannerTokenBtn').addEventListener('click', openTokenModal);
}
function hideBanner() { $('#banner').classList.add('hidden'); }

/* ---------- 令牌更新弹窗 ---------- */
function openTokenModal(prefill) {
  $('#tokenInput').value = prefill !== undefined ? prefill : getLocalToken();
  $('#tokenMsg').className = 'calc-preview';
  $('#tokenMsg').textContent = getLocalToken() ? '当前浏览器已保存一个令牌，可粘贴新令牌替换。' : '尚未保存令牌（将使用服务端默认令牌）。';
  $('#tokenMask').classList.remove('hidden');
  setTimeout(() => $('#tokenInput').focus(), 40);
}
function closeTokenModal() { $('#tokenMask').classList.add('hidden'); }

async function verifyAndSaveToken() {
  const t = $('#tokenInput').value.trim();
  const msg = $('#tokenMsg');
  if (!t) { msg.className = 'calc-preview err'; msg.textContent = '请先粘贴令牌'; return; }
  msg.className = 'calc-preview';
  msg.textContent = '正在用该令牌读取多维表格…';
  const btn = $('#tokenVerify'); btn.disabled = true;
  try {
    const r = await fetch('/api/verify-token', { method: 'POST', headers: { 'X-Feishu-token': t } });
    const j = await r.json().catch(() => ({ ok: false, message: '响应解析失败' }));
    if (j.ok) {
      setLocalToken(t);
      msg.className = 'calc-preview ok';
      msg.textContent = `✓ 验证成功，已读取 ${j.records} 条记录，令牌已保存到本浏览器。`;
      toast('令牌已更新');
      setTimeout(async () => { closeTokenModal(); await loadState(); }, 700);
    } else {
      msg.className = 'calc-preview err';
      msg.textContent = '✗ 验证失败：' + (j.message || '令牌无效');
    }
  } catch (err) {
    msg.className = 'calc-preview err';
    msg.textContent = '✗ 验证失败：' + err.message;
  } finally { btn.disabled = false; }
}

function renderMonthSelect() {
  const months = new Set(S.records.map((r) => monthOf(r.date)));
  months.add(monthOf(todayStr()));
  const list = Array.from(months).sort().reverse();
  if (!S.month || !list.includes(S.month)) {
    const cur = monthOf(todayStr());
    S.month = months.has(cur) ? cur : (list.find((m) => m !== cur && hasRecords(m)) || cur);
  }
  $('#monthSelect').innerHTML = list.map((m) => `<option value="${m}"${m === S.month ? ' selected' : ''}>${m.replace('-', ' 年 ')} 月</option>`).join('');
}
const hasRecords = (m) => S.records.some((r) => monthOf(r.date) === m);

function renderAll() { renderToday(); renderStats(); renderChart30(); renderWeekList(); renderRecent(); renderRecords(); renderAnalysis(); renderSettings(); }
function recsOfMonth(month = S.month) { return S.records.filter((r) => monthOf(r.date) === month).sort((a, b) => a.date.localeCompare(b.date)); }

function renderToday() {
  const today = todayStr(), rec = S.records.find((r) => r.date === today);
  $('#todayLabel').textContent = `${today} ${WEEK[weekdayOf(today)]}`;
  $('#todayIn').textContent = rec?.inTime || '--:--';
  $('#todayOut').textContent = rec?.outTime || '--:--';
  const ot = rec ? computeOt(rec) : null;
  $('#todayOt').textContent = ot ? `${fmtHours(ot.minutes)}h` : '--';
  const stateEl = $('#punchState');
  stateEl.className = 'punch-state';
  if (!rec || (!rec.inTime && !rec.outTime)) {
    stateEl.textContent = '未打卡';
    $('#punchHint').textContent = '点击「上班打卡」记录到岗时间，下班时再点「下班打卡」';
  } else if (!rec.outTime) {
    const mins = Math.max(0, toMin(nowHM()) - toMin(rec.inTime));
    stateEl.textContent = `在岗中 · ${Math.floor(mins / 60)}h${pad(mins % 60)}m`;
    $('#punchHint').textContent = '已记录上班时间，下班时点击右侧按钮';
  } else {
    const w = workedMinutes(rec);
    stateEl.textContent = `已打下班卡 · 在岗 ${fmtHours(w)}h`;
    stateEl.classList.add('warm');
    $('#punchHint').textContent = '如需修正，可在「打卡记录」中编辑该条记录';
  }
}

function renderStats() {
  const list = recsOfMonth();
  const ots = list.map((r) => computeOt(r)).filter(Boolean);
  const total = ots.reduce((s, o) => s + o.minutes, 0);
  const days = ots.filter((o) => o.minutes > 0).length;
  const workdays = list.filter((r) => (r.dayType || autoDayType(r.date)) === '法定工作日' && r.inTime).length;
  $('#statMonthOt').innerHTML = `${fmtHours(total)}<small>h</small>`;
  $('#statMonthOtSub').textContent = `${list.length} 条记录 · ${days} 天有加班`;
  $('#statOtDays').innerHTML = `${days}<small>天</small>`;
  $('#statOtDaysSub').textContent = `本月出勤 ${workdays} 个工作日`;
  $('#monthSpark').innerHTML = lastNDays(14).map((d) => barFor(findRec(d), 34)).join('');
  $('#monthSpark2').innerHTML = lastNDays(30).map((d) => barFor(findRec(d), 34)).join('');
}
function barFor(rec, h) {
  const ot = rec ? computeOt(rec) : null;
  const ratio = ot && ot.minutes ? Math.min(1, ot.minutes / 180) : 0;
  return `<i class="${ratio > 0 ? 'on' : ''}" style="height:${Math.max(3, Math.round(ratio * h))}px"></i>`;
}
function findRec(date) { return S.records.find((r) => r.date === date); }
function lastNDays(n) {
  const out = [], base = new Date(`${todayStr()}T00:00:00+08:00`).getTime();
  for (let i = n - 1; i >= 0; i--) { const d = new Date(base - i * 86400000); out.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`); }
  return out;
}

function renderChart30() {
  const days = lastNDays(30);
  const values = days.map((d) => { const rec = findRec(d); const ot = rec ? computeOt(rec) : null; return ot ? ot.minutes : 0; });
  const max = Math.max(60, ...values);
  $('#chart30').innerHTML = days.map((d, i) => {
    const v = values[i], h = Math.max(3, Math.round((v / max) * 118));
    const label = i % 5 === 0 || i === days.length - 1 ? d.slice(5) : '';
    return `<div class="bar-wrap" title="${d} 加班 ${fmtHours(v)}h"><div class="bar ${v ? '' : 'zero'}" style="height:${h}px"><span>${v ? fmtHours(v) + 'h' : ''}</span></div><div class="x-label">${label}</div></div>`;
  }).join('');
}

function renderWeekList() {
  const today = todayStr(), w = weekdayOf(today) || 7;
  const monday = new Date(`${today}T00:00:00+08:00`).getTime() - (w - 1) * 86400000;
  const days = [];
  for (let i = 0; i < 7; i++) { const d = new Date(monday + i * 86400000); days.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`); }
  $('#weekRange').textContent = `${days[0].slice(5)} ~ ${days[6].slice(5)}`;
  $('#weekList').innerHTML = days.map((d, i) => {
    const rec = findRec(d);
    const worked = rec ? workedMinutes(rec) : null;
    const ot = rec ? computeOt(rec) : null;
    const normal = worked == null ? 0 : Math.min(worked, 9 * 60);
    const otMin = ot ? ot.minutes : 0;
    const wNormal = Math.min(100, (normal / (13 * 60)) * 100);
    const wOt = Math.min(100 - wNormal, (otMin / (13 * 60)) * 100);
    const times = rec && rec.inTime ? `${rec.inTime}–${rec.outTime || '在岗'}` : '未打卡';
    return `<div class="wk-row"><span class="wk-day">${WEEK[(i + 1) % 7]}</span><span class="wk-bar"><i style="width:${wNormal}%"></i><i class="ot" style="width:${wOt}%"></i></span><span class="wk-times">${times}${otMin ? ` · <b style="color:var(--warm)">+${fmtHours(otMin)}h</b>` : ''}</span></div>`;
  }).join('');
}

function rowHtml(rec, withWeek) {
  const ot = computeOt(rec), worked = workedMinutes(rec);
  const type = rec.dayType || autoDayType(rec.date);
  const typeTag = type === '法定工作日' ? '' : `<span class="tag ${type === '周末' ? 'weekend' : 'holiday'}">${type}</span>`;
  const missing = !rec.inTime || !rec.outTime;
  return `<tr data-id="${rec.recordId}">
    <td class="num">${rec.date}</td>${withWeek ? `<td>${WEEK[weekdayOf(rec.date)]}</td>` : ''}
    <td class="num">${rec.inTime || '<span class="tag miss">缺</span>'}</td>
    <td class="num">${rec.outTime || '<span class="tag miss">缺</span>'}</td>
    <td class="num">${worked == null ? '—' : fmtHours(worked) + 'h'}</td>
    <td class="num">${ot && ot.minutes ? `<span class="tag warm">${fmtHours(ot.minutes)}h</span>` : missing ? '—' : '0'}</td>
    <td>${typeTag}${escapeHtml(rec.note || '')}</td>
    <td><div class="row-actions"><button class="icon-btn" data-act="edit" title="编辑">✎</button><button class="icon-btn" data-act="del" title="删除">🗑</button></div></td>
  </tr>`;
}

function renderRecent() {
  const list = [...S.records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  $('#recentBody').innerHTML = list.length ? list.map((r) => rowHtml(r, false)).join('') : `<tr><td colspan="7"><div class="empty">还没有记录，点击右上角「新增记录」或去今日打卡</div></td></tr>`;
}

function renderRecords() {
  const keyword = $('#searchInput')?.value.trim() || '';
  const filter = $('#filterType')?.value || 'all';
  let list = S.records.filter((r) => monthOf(r.date) === S.month);
  if (keyword) list = list.filter((r) => r.date.includes(keyword) || (r.note || '').includes(keyword));
  if (filter === 'ot') list = list.filter((r) => (computeOt(r)?.minutes || 0) > 0);
  if (filter === 'weekend') list = list.filter((r) => (r.dayType || autoDayType(r.date)) !== '法定工作日');
  if (filter === 'missing') list = list.filter((r) => !r.inTime || !r.outTime);
  list.sort((a, b) => b.date.localeCompare(a.date));
  $('#recordCount').textContent = `共 ${list.length} 条${keyword || filter !== 'all' ? '（已筛选）' : ''}`;
  $('#recordsBody').innerHTML = list.length ? list.map((r) => rowHtml(r, true)).join('') : `<tr><td colspan="8"><div class="empty">该月暂无匹配记录</div></td></tr>`;
}

function renderAnalysis() {
  const list = recsOfMonth();
  const items = list.map((r) => ({ rec: r, ot: computeOt(r) })).filter((x) => x.ot && x.ot.minutes > 0);
  const total = items.reduce((s, x) => s + x.ot.minutes, 0);
  $('#kpiOt').textContent = `${fmtHours(total)}h`;
  $('#kpiOtNote').textContent = `${items.length} 天加班 · 折合 ${(total / 60 / 8).toFixed(1)} 个工作日`;
  const punchDays = list.filter((r) => r.inTime && r.outTime).length || 1;
  $('#kpiAvg').textContent = `${fmtHours(Math.round(total / punchDays))}h`;
  const outs = list.filter((r) => r.outTime).map((r) => toMin(r.outTime));
  const avgOut = outs.length ? outs.reduce((a, b) => a + b, 0) / outs.length : null;
  $('#kpiLeave').textContent = avgOut == null ? '--' : minToHM(avgOut);
  $('#kpiLeaveNote').textContent = `${list.filter((r) => r.outTime).length} 次下班打卡平均`;
  const latest = list.filter((r) => r.outTime).sort((a, b) => toMin(b.outTime) - toMin(a.outTime))[0];
  $('#kpiLatest').textContent = latest ? latest.outTime : '--';
  $('#kpiLatestNote').textContent = latest ? `${latest.date} ${WEEK[weekdayOf(latest.date)]}` : '暂无数据';

  const days = daysInMonth(S.month);
  const max = Math.max(60, ...days.map((d) => { const rec = findRec(d); const ot = rec ? computeOt(rec) : null; return ot ? ot.minutes : 0; }));
  $('#trendNote').textContent = `${S.month} · 单位：小时`;
  $('#chartTrend').innerHTML = days.map((d) => {
    const rec = findRec(d); const ot = rec ? computeOt(rec) : null;
    const v = ot ? ot.minutes : 0, h = Math.max(3, Math.round((v / max) * 176));
    return `<div class="bar-wrap" title="${d} ${fmtHours(v)}h"><div class="bar ${v ? '' : 'zero'}" style="height:${h}px"><span>${v ? fmtHours(v) : ''}</span></div><div class="x-label">${Number(d.slice(-2))}</div></div>`;
  }).join('');

  const agg = Array.from({ length: 7 }, () => ({ total: 0, days: 0 }));
  S.records.forEach((r) => { const ot = computeOt(r); const w = weekdayOf(r.date); agg[w].days += 1; if (ot) agg[w].total += ot.minutes; });
  const maxAvg = Math.max(1, ...agg.map((a) => (a.days ? a.total / a.days : 0)));
  $('#weekdayBars').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((w) => {
    const a = agg[w], avg = a.days ? a.total / a.days : 0, pct = Math.min(100, (avg / maxAvg) * 100);
    return `<div class="wd-row"><span class="muted">${WEEK[w]}</span><span class="wd-track"><i class="wd-fill ${w === 0 || w === 6 ? 'warm' : ''}" style="display:block;width:${pct}%"></i></span><span class="wd-val">${fmtHours(Math.round(avg))}h</span></div>`;
  }).join('');

  const months = Array.from(new Set(S.records.map((r) => monthOf(r.date)))).sort().reverse();
  const monthTotals = months.map((m) => { const rl = S.records.filter((r) => monthOf(r.date) === m); const t = rl.reduce((s, r) => s + (computeOt(r)?.minutes || 0), 0); const d = rl.filter((r) => (computeOt(r)?.minutes || 0) > 0).length; return { m, t, d }; });
  const maxM = Math.max(1, ...monthTotals.map((x) => x.t));
  $('#monthTable').innerHTML = monthTotals.map((x) => `<div class="mt-row"><span>${x.m}</span><span class="mt-track"><i style="width:${(x.t / maxM) * 100}%"></i></span><span class="mt-num">${fmtHours(x.t)}h</span><span class="mt-days">${x.d} 天</span></div>`).join('');

  const top = [...items].sort((a, b) => b.ot.minutes - a.ot.minutes).slice(0, 5);
  $('#rankList').innerHTML = top.length ? top.map((x, i) => `<div class="rank-row"><span class="rank-no">${i + 1}</span><span>${x.rec.date} <span class="rank-meta">${WEEK[weekdayOf(x.rec.date)]} · ${x.rec.inTime || '--'}–${x.rec.outTime || '--'}</span></span><strong style="color:var(--warm)">${fmtHours(x.ot.minutes)}h</strong></div>`).join('') : `<div class="empty">本月暂无加班记录</div>`;
}

function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${month}-${pad(i + 1)}`);
}

const MAPPING_ROLES = [['date', '日期'], ['inTime', '上班时间'], ['outTime', '下班时间'], ['dayType', '日期类型'], ['note', '备注'], ['overtime', '加班时长（公式）']];
function renderSettings() {
  const box = $('#mappingForm');
  $('#mappingEmpty').classList.toggle('hidden', S.fields.length > 0);
  box.querySelectorAll('.mapping-row').forEach((n) => n.remove());
  if (S.fields.length) {
    box.insertAdjacentHTML('beforeend', MAPPING_ROLES.map(([key, label]) => `<label class="field mapping-row"><span>${label}</span><select class="select map-select" data-key="${key}"><option value="">— 不使用 —</option>${S.fields.map((f) => `<option value="${escapeHtml(f.fieldName)}"${S.mapping[key] === f.fieldName ? ' selected' : ''}>${escapeHtml(f.fieldName)}（${escapeHtml(f.typeName)}）</option>`).join('')}</select></label>`).join(''));
  }
  $('#cfgBase').value = S.base.baseToken || '';
  $('#cfgTable').value = S.base.tableId || '';
  const localTk = getLocalToken();
  $('#cfgToken').value = localTk ? `${localTk.slice(0, 12)}…（已保存到本浏览器）` : '';
  const r = S.rules || {};
  $('#ruleSummary').innerHTML = `
    <div class="rule-item"><span>标准下班时间</span><strong>${escapeHtml(r.endTime || '17:00')}</strong></div>
    <div class="rule-item"><span>加班起算</span><strong>工作日 ${escapeHtml(r.endTime || '17:00')} 之后</strong></div>
    <div class="rule-item"><span>午休扣除</span><strong>${escapeHtml(r.lunchStart || '12:00')}–${escapeHtml(r.lunchEnd || '13:00')}（周末/节假日）</strong></div>
    <div class="rule-item"><span>最小粒度</span><strong>${escapeHtml(String(r.minGranularity || 15))} 分钟，向下取整</strong></div>
    <div class="rule-item"><span>全时段计加班</span><strong>${escapeHtml((r.weekendTypes || []).join('、'))}</strong></div>`;
}

function openModal(rec) {
  S.editing = rec ? rec.recordId : null;
  $('#modalTitle').textContent = rec ? '编辑记录' : '新增记录';
  $('#fDate').value = rec?.date || todayStr();
  $('#fIn').value = rec?.inTime || '';
  $('#fOut').value = rec?.outTime || '';
  $('#fNote').value = rec?.note || '';
  $('#fType').value = rec?.dayType || autoDayType(rec?.date || todayStr());
  updatePreview();
  $('#modalMask').classList.remove('hidden');
  setTimeout(() => $('#fDate').focus(), 40);
}
function closeModal() { $('#modalMask').classList.add('hidden'); S.editing = null; }

function updatePreview() {
  const rec = { date: $('#fDate').value, inTime: $('#fIn').value, outTime: $('#fOut').value, dayType: $('#fType').value, overtimeHours: null };
  const el = $('#calcPreview');
  if (!rec.date) return (el.textContent = '请选择日期');
  if (!rec.inTime || !rec.outTime) { el.textContent = `${rec.date} ${WEEK[weekdayOf(rec.date)]} · 缺卡，加班不计入`; return; }
  const ot = computeOt(rec), w = workedMinutes(rec);
  el.innerHTML = `${rec.date} ${WEEK[weekdayOf(rec.date)]} · 在岗 <b>${fmtHours(w)}h</b>，预计加班 <b>${fmtHours(ot.minutes)}h</b> <span class="muted">（按表格公式口径，保存后以表内公式结果为准）</span>`;
}

async function saveRecord() {
  const body = { date: $('#fDate').value, inTime: $('#fIn').value, outTime: $('#fOut').value, note: $('#fNote').value.trim(), dayType: $('#fType').value };
  if (!body.date) return toast('请选择日期', true);
  const btn = $('#btnSave'); btn.disabled = true;
  try {
    if (S.editing) await api(`/api/records/${S.editing}`, { method: 'PATCH', body });
    else await api('/api/records', { method: 'POST', body });
    closeModal(); toast('已保存到多维表格'); await loadState();
  } catch (err) { toast(err.message, true); }
  finally { btn.disabled = false; }
}

async function deleteRecord(recordId) {
  const rec = S.records.find((r) => r.recordId === recordId);
  if (!rec) return;
  if (!confirm(`删除 ${rec.date} 的打卡记录？该操作会同步删除飞书表格中的这一行。`)) return;
  try { await api(`/api/records/${recordId}`, { method: 'DELETE' }); toast('已删除'); await loadState(); }
  catch (err) { toast(err.message, true); }
}

async function punch(kind) {
  const today = todayStr(), now = nowHM();
  const rec = S.records.find((r) => r.date === today);
  const payload = { date: today, inTime: rec?.inTime || '', outTime: rec?.outTime || '', note: rec?.note || '', dayType: rec?.dayType || autoDayType(today) };
  if (kind === 'in') payload.inTime = now; else payload.outTime = now;
  try {
    if (rec) await api(`/api/records/${rec.recordId}`, { method: 'PATCH', body: payload });
    else await api('/api/records', { method: 'POST', body: payload });
    toast(kind === 'in' ? `上班打卡 ${now}` : `下班打卡 ${now}`);
    await loadState();
  } catch (err) { toast(err.message, true); }
}

async function saveSettings() {
  const fieldMap = {};
  $$('.map-select').forEach((sel) => (fieldMap[sel.dataset.key] = sel.value));
  const body = { baseToken: $('#cfgBase').value.trim(), tableId: $('#cfgTable').value.trim(), fieldMap };
  try { await api('/api/settings', { method: 'PUT', body }); toast('设置已保存，正在重新连接…'); await loadState(); }
  catch (err) { toast(err.message, true); }
}

function switchView(view) {
  S.view = view;
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
  const titles = { today: ['今日打卡', '记录上下班时间，自动核算加班'], records: ['打卡记录', '增删改查全部考勤记录'], analysis: ['加班分析', '按日 / 周 / 月拆解加班投入'], settings: ['设置', '数据源、字段映射与计算口径'] };
  $('#pageTitle').textContent = titles[view][0];
  $('#pageSub').textContent = titles[view][1];
  $('#monthSelect').style.visibility = view === 'settings' ? 'hidden' : 'visible';
  if (view === 'records') renderRecords();
}

function bind() {
  $$('.nav-item').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
  $$('[data-jump]').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.jump)));
  $('#monthSelect').addEventListener('change', (e) => { S.month = e.target.value; renderStats(); renderRecent(); renderRecords(); renderAnalysis(); });
  $('#btnNew').addEventListener('click', () => openModal(null));
  $('#modalClose').addEventListener('click', closeModal);
  $('#btnCancel').addEventListener('click', closeModal);
  $('#btnSave').addEventListener('click', saveRecord);
  $('#modalMask').addEventListener('click', (e) => { if (e.target.id === 'modalMask') closeModal(); });
  ['#fDate', '#fIn', '#fOut', '#fType'].forEach((sel) => $(sel).addEventListener('change', updatePreview));
  $('#btnPunchIn').addEventListener('click', () => punch('in'));
  $('#btnPunchOut').addEventListener('click', () => punch('out'));
  $('#btnSaveSettings').addEventListener('click', saveSettings);

  /* 令牌弹窗 */
  $('#btnToken').addEventListener('click', () => openTokenModal());
  $('#btnToken2').addEventListener('click', () => openTokenModal());
  $('#tokenClose').addEventListener('click', closeTokenModal);
  $('#tokenVerify').addEventListener('click', verifyAndSaveToken);
  $('#tokenClear').addEventListener('click', () => {
    setLocalToken('');
    $('#tokenInput').value = '';
    $('#tokenMsg').className = 'calc-preview';
    $('#tokenMsg').textContent = '已清除本浏览器令牌，将回退到服务端默认令牌。';
  });
  $('#tokenMask').addEventListener('click', (e) => { if (e.target.id === 'tokenMask') closeTokenModal(); });

  $('#btnReload').addEventListener('click', async () => {
    try { await api('/api/refresh', { method: 'POST' }); await loadState(); toast('已同步最新数据'); }
    catch (err) { toast(err.message, true); }
  });
  $('#searchInput').addEventListener('input', renderRecords);
  $('#filterType').addEventListener('change', renderRecords);
  document.body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]'); if (!btn) return;
    const tr = btn.closest('tr[data-id]'); if (!tr) return;
    const id = tr.dataset.id;
    if (btn.dataset.act === 'edit') openModal(S.records.find((r) => r.recordId === id));
    if (btn.dataset.act === 'del') deleteRecord(id);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeTokenModal(); } });
  setInterval(() => {
    const d = new Date(Date.now() + 8 * 3600 * 1000);
    $('#clock').textContent = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
    if (S.view === 'today') renderToday();
  }, 1000);
}

bind();
loadState();
