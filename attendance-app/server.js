'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 8000);
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const TMP_ROOT = process.env.TMPDIR || '/tmp';

function resolveDataDir() {
  for (const dir of [path.join(ROOT, 'data'), path.join(TMP_ROOT, 'attendance-app-data')]) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch { /* try next */ }
  }
  return path.join(TMP_ROOT, 'attendance-app-data');
}

const DATA_DIR = resolveDataDir();
const CONFIG_PATH = path.join(DATA_DIR, 'config.json');
const OFFSET = 8 * 3600 * 1000; // Asia/Shanghai
const FEISHU = 'https://open.feishu.cn/open-apis';

/* 部署时可随包附带 runtime-config.json（不进入前端静态目录），用于预置凭据与数据源 */
const RUNTIME_CONFIG = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'runtime-config.json'), 'utf8')); }
  catch { return {}; }
})();

const DEFAULT_CONFIG = {
  baseToken: 'Eu75bCNHFaHgtKsV0iXcH1UWnS4',
  tableId: 'tblgaBe9Ns31p2IZ',
  fieldMap: {
    date: '日期', inTime: '上班时间', outTime: '下班时间',
    note: '备注', dayType: '日期类型', overtime: '当日加班时长',
  },
  rules: {
    endTime: '17:00', lunchStart: '12:00', lunchEnd: '13:00',
    minGranularity: 15, weekendTypes: ['周末', '法定节假日'],
  },
};

const BASE_CONFIG = {
  ...DEFAULT_CONFIG,
  ...RUNTIME_CONFIG,
  fieldMap: { ...DEFAULT_CONFIG.fieldMap, ...(RUNTIME_CONFIG.fieldMap || {}) },
  rules: { ...DEFAULT_CONFIG.rules, ...(RUNTIME_CONFIG.rules || {}) },
};

function readConfig() {
  try {
    const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    return {
      ...BASE_CONFIG, ...raw,
      fieldMap: { ...BASE_CONFIG.fieldMap, ...(raw.fieldMap || {}) },
      rules: { ...BASE_CONFIG.rules, ...(raw.rules || {}) },
    };
  } catch {
    return JSON.parse(JSON.stringify(BASE_CONFIG));
  }
}

function writeConfig(next) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf8');
}

/* 只读 config.json 原始差异项，不合并 BASE_CONFIG，避免把 runtime-config 的初始值固化下来 */
function readRawConfig() {
  try { return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')); }
  catch { return {}; }
}

const pad = (n) => String(n).padStart(2, '0');

function msFromLocal(dateStr, timeStr = '00:00') {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const [hh, mm] = String(timeStr || '00:00').split(':').map(Number);
  return Date.UTC(y, m - 1, d, hh || 0, mm || 0) - OFFSET;
}

function localParts(ms) {
  const dt = new Date(ms + OFFSET);
  return {
    date: `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`,
    time: `${pad(dt.getUTCHours())}:${pad(dt.getUTCMinutes())}`,
  };
}

function cellText(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(cellText).join('');
  if (typeof v === 'object') {
    if (typeof v.text === 'string') return v.text;
    if (typeof v.name === 'string') return v.name;
    if ('value' in v) return cellText(v.value);
  }
  return '';
}

function cellNumber(v) {
  if (v == null) return null;
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) return v.length ? cellNumber(v[0]) : null;
  if (typeof v === 'object') return 'value' in v ? cellNumber(v.value) : null;
  const n = Number(String(v).trim());
  return Number.isFinite(n) ? n : null;
}

function cellMs(v) {
  if (v == null) return null;
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) {
    for (const item of v) { const ms = cellMs(item); if (ms) return ms; }
    return null;
  }
  if (typeof v === 'object') {
    if (typeof v.value === 'number') return v.value;
    return 'value' in v ? cellMs(v.value) : null;
  }
  const s = String(v).trim();
  if (/^\d{10,13}$/.test(s)) return Number(s.length === 10 ? Number(s) * 1000 : Number(s));
  const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return msFromLocal(`${m[1]}-${pad(m[2])}-${pad(m[3])}`, m[4] ? `${pad(m[4])}:${m[5]}` : '00:00');
  return null;
}

/* 与多维表格公式同口径 */
const toMin = (t, fb = 0) => {
  if (!t) return fb;
  const [h, m] = String(t).split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : fb;
};

function computeOvertime(record, rules) {
  if (!record.inTime || !record.outTime) return null;
  let inMin = toMin(record.inTime);
  let outMin = toMin(record.outTime);
  if (outMin <= inMin) outMin += 24 * 60;
  const weekend = (rules.weekendTypes || []).includes(record.dayType);
  const granularity = Number(rules.minGranularity || 0);
  let minutes;
  if (!weekend) {
    minutes = Math.max(0, outMin - toMin(rules.endTime, 17 * 60));
  } else {
    minutes = Math.max(0, outMin - inMin);
    if (inMin <= toMin(rules.lunchStart, 12 * 60) && outMin >= toMin(rules.lunchEnd, 13 * 60)) {
      minutes -= toMin(rules.lunchEnd, 13 * 60) - toMin(rules.lunchStart, 12 * 60);
    }
  }
  if (granularity > 0) minutes = Math.floor(minutes / granularity) * granularity;
  return { overtimeMinutes: minutes, overtimeHours: Math.round((minutes / 60) * 100) / 100, workedMinutes: outMin - inMin, isWeekend: weekend };
}

/* ---------- 凭据链：请求头(网页粘贴) > 自建应用(自动续期) > 配置文件 > 环境变量 ---------- */
const appToken = { token: '', expiresAt: 0 };

function appCreds(cfg) {
  const c = cfg || {};
  const id = c.appId || process.env.FEISHU_APP_ID || '';
  const secret = c.appSecret || process.env.FEISHU_APP_SECRET || '';
  return id && secret ? { id, secret } : null;
}

async function tenantToken(creds) {
  if (appToken.token && Date.now() < appToken.expiresAt - 300000) return appToken.token;
  const res = await fetch(`${FEISHU}/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ app_id: creds.id, app_secret: creds.secret }),
  });
  const json = await res.json().catch(() => ({}));
  if (json.code !== 0 || !json.tenant_access_token) throw new FeishuError(`自建应用凭据无效：${json.msg || json.code}`, json.code);
  appToken.token = json.tenant_access_token;
  appToken.expiresAt = Date.now() + (Number(json.expire || 7200) - 60) * 1000;
  return appToken.token;
}

async function resolveToken(req) {
  const header = req?.headers?.['x-feishu-token'];
  if (header) return { token: header, source: '网页填写' };
  const cfg = readConfig();
  const creds = appCreds(cfg);
  if (creds) {
    try { return { token: await tenantToken(creds), source: '自建应用' }; }
    catch (err) { console.warn('[auth] 自建应用令牌获取失败，回退到静态令牌:', err.message); }
  }
  if (cfg.token) return { token: cfg.token, source: '配置文件' };
  const envToken = process.env.FEISHU_USER_ACCESS_TOKEN || process.env.LARKSUITE_CLI_USER_ACCESS_TOKEN;
  if (envToken) return { token: envToken, source: '环境变量' };
  return { token: '', source: '未配置' };
}

class FeishuError extends Error {
  constructor(message, code) { super(message); this.code = code; }
  get isTokenError() {
    return this.code === 99991663 || this.code === 99991661 || this.code === 99991668
      || /token.*expired|authentication token|invalid.*token|令牌已失效|令牌已过期/i.test(this.message || '');
  }
}

function friendly(code, msg) {
  if (code === 91403 || code === 1254302) return '无权访问该多维表格，请确认表已共享给当前账号';
  if (code === 1254005 || code === 1254040) return '多维表格或数据表不存在，请检查链接';
  if (code === 99991663 || code === 99991661 || code === 99991668) return '飞书令牌已失效，请点击「更新令牌」重新获取';
  if (code === 1254291) return '写入过于频繁，请稍后重试';
  if (msg && /token.*expired|authentication token|invalid.*token/i.test(msg)) return '飞书访问令牌已过期（约 2 小时有效），请点击「更新令牌」粘贴新令牌';
  return msg || `飞书接口错误 ${code}`;
}

async function feishu(req, method, apiPath, body) {
  const { token } = await resolveToken(req);
  if (!token) throw new FeishuError('缺少飞书访问令牌，请点击「更新令牌」填写', 'no-token');
  const res = await fetch(FEISHU + apiPath, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=utf-8' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (json.code !== 0) throw new FeishuError(friendly(json.code, json.msg), json.code);
  return json.data;
}

const basePath = (cfg) => `/bitable/v1/apps/${cfg.baseToken}/tables/${cfg.tableId}`;

const FIELD_TYPE_NAME = {
  1: '文本', 2: '数字', 3: '单选', 4: '多选', 5: '日期', 7: '复选框', 11: '人员', 13: '电话',
  15: '链接', 17: '附件', 18: '关联', 20: '公式', 21: '查找引用', 22: '地理位置', 23: '群聊',
  1001: '创建时间', 1002: '更新时间', 1003: '创建人', 1004: '修改人', 1005: '自动编号',
};
const READONLY_TYPES = new Set([20, 21, 1001, 1002, 1003, 1004, 1005]);

async function listFields(req, cfg) {
  const data = await feishu(req, 'GET', `${basePath(cfg)}/fields?page_size=100`);
  return (data.items || []).map((f) => ({
    fieldId: f.field_id, fieldName: f.field_name,
    type: typeof f.type === 'number' ? f.type : null,
    typeName: FIELD_TYPE_NAME[f.type] || String(f.type || ''),
    options: (f.property?.options || []).map((o) => o.name),
  }));
}

async function listRecords(req, cfg, fields) {
  const items = [];
  let pageToken = '';
  do {
    const data = await feishu(req, 'POST', `${basePath(cfg)}/records/search?page_size=500`, {
      ...(pageToken ? { page_token: pageToken } : {}),
    });
    items.push(...(data.items || []));
    pageToken = data.has_more ? data.page_token : '';
  } while (pageToken);
  return items.map((r) => normalizeRecord(r, cfg, fields));
}

function normalizeRecord(r, cfg, fields) {
  const byName = new Map(fields.map((f) => [f.fieldName, f]));
  const get = (name) => (name ? r.fields?.[name] : undefined);
  const dateField = byName.get(cfg.fieldMap.date);
  let date = '', inTime = '', outTime = '';

  if (dateField) {
    const ms = cellMs(get(cfg.fieldMap.date));
    if (ms) date = localParts(ms).date;
    else {
      const m = cellText(get(cfg.fieldMap.date)).match(/(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})/);
      if (m) date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    }
  }
  const timeOf = (name) => {
    const f = byName.get(name);
    if (!f) return { time: '', ms: null };
    if (f.type === 5 || f.type === 1001 || f.type === 1002) {
      const ms = cellMs(get(name));
      return ms ? { time: localParts(ms).time, ms } : { time: '', ms: null };
    }
    const txt = cellText(get(name));
    const m = txt.match(/(\d{1,2}):(\d{2})/);
    return { time: m ? `${pad(m[1])}:${m[2]}` : '', ms: null };
  };
  const inV = timeOf(cfg.fieldMap.inTime);
  const outV = timeOf(cfg.fieldMap.outTime);
  inTime = inV.time; outTime = outV.time;
  if (!date && inV.ms) date = localParts(inV.ms).date;

  return {
    recordId: r.record_id, date, inTime, outTime,
    note: cellText(get(cfg.fieldMap.note)),
    dayType: cellText(get(cfg.fieldMap.dayType)),
    overtimeHours: cellNumber(get(cfg.fieldMap.overtime)),
  };
}

function buildPayload(input, cfg, fields) {
  const byName = new Map(fields.map((f) => [f.fieldName, f]));
  const payload = {};
  const put = (name, value, kind) => {
    if (!name) return;
    const f = byName.get(name);
    if (!f || READONLY_TYPES.has(f.type)) return;
    if (value === '' || value == null) {
      payload[name] = f.type === 5 || f.type === 3 ? null : f.type === 4 ? [] : '';
      return;
    }
    if (kind === 'date') payload[name] = f.type === 5 ? msFromLocal(value, '00:00') : String(value);
    else if (kind === 'time') payload[name] = f.type === 5 ? msFromLocal(input.date, value) : String(value);
    else if (kind === 'select') payload[name] = f.type === 4 ? [String(value)] : String(value);
    else payload[name] = String(value);
  };
  put(cfg.fieldMap.date, input.date, 'date');
  put(cfg.fieldMap.inTime, input.inTime, 'time');
  put(cfg.fieldMap.outTime, input.outTime, 'time');
  put(cfg.fieldMap.note, input.note, 'text');
  put(cfg.fieldMap.dayType, input.dayType, 'select');
  if (!Object.keys(payload).length) throw new FeishuError('没有可写入的字段，请先在设置中完成字段映射', 'no-mapping');
  return payload;
}

/* ---------- 同步缓存 ---------- */
const SYNC_INTERVAL_SEC = Math.max(60, Number(process.env.SYNC_INTERVAL_SEC || 300));
const cache = { records: [], fields: [], mapping: null, syncedAt: 0, error: null, syncing: null };

async function syncNow(req) {
  if (cache.syncing) return cache.syncing;
  cache.syncing = (async () => {
    const cfg = readConfig();
    const fields = await listFields(req, cfg);
    const records = await listRecords(req, cfg, fields);
    cache.fields = fields; cache.records = records; cache.mapping = cfg.fieldMap;
    cache.syncedAt = Date.now(); cache.error = null;
  })().catch((err) => { cache.error = err.message; throw err; }).finally(() => { cache.syncing = null; });
  return cache.syncing;
}

function scheduleSync() {
  const timer = setInterval(() => { syncNow(null).catch((err) => console.warn('[sync] failed:', err.message)); }, SYNC_INTERVAL_SEC * 1000);
  timer.unref?.();
}

/* ---------- http helpers ---------- */
function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 2e6) reject(new Error('payload too large')); });
    req.on('end', () => { if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch { reject(new Error('invalid json')); } });
    req.on('error', reject);
  });
}

async function handleState(req, res, cfg) {
  const token = await resolveToken(req);
  let firstSyncError = null;
  if (!cache.syncedAt) {
    try { await syncNow(req); } catch (err) { firstSyncError = err.message; }
  } else if (Date.now() - cache.syncedAt > SYNC_INTERVAL_SEC * 1000) {
    syncNow(req).catch(() => {});
  }
  const ok = !!cache.syncedAt;
  const staleMinutes = cache.syncedAt ? Math.round((Date.now() - cache.syncedAt) / 60000) : null;
  let message = '已连接飞书多维表格';
  let tokenExpired = false;
  if (!ok) { message = firstSyncError || cache.error || '无法连接飞书多维表格'; }
  else if (cache.error) { message = `实时同步失败（${cache.error}），当前展示 ${staleMinutes} 分钟前的数据`; }
  if (/令牌已失效|令牌已过期|token.*expired|authentication token/i.test(message)) tokenExpired = true;

  sendJson(res, 200, {
    ok, connection: { ok, message, tokenExpired },
    base: { baseToken: cfg.baseToken, tableId: cfg.tableId },
    tokenSource: token.source,
    fields: cache.fields, mapping: cache.mapping || cfg.fieldMap,
    rules: cfg.rules, records: cache.records,
    syncedAt: cache.syncedAt, syncIntervalSec: SYNC_INTERVAL_SEC,
  });
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const cfg = readConfig();

  if (p === '/api/state' && req.method === 'GET') return handleState(req, res, cfg);

  /* 用请求头里的令牌立即校验并同步；成功即证明令牌有效（网页「更新令牌」用） */
  if ((p === '/api/refresh' || p === '/api/verify-token') && req.method === 'POST') {
    try {
      await syncNow(req);
      return sendJson(res, 200, { ok: true, syncedAt: cache.syncedAt, records: cache.records.length });
    } catch (err) {
      return sendJson(res, 200, { ok: false, message: err.message, syncedAt: cache.syncedAt });
    }
  }

  if (p === '/api/settings' && req.method === 'PUT') {
    const body = await readBody(req);
    const next = { ...readRawConfig() };
    if (body.baseToken) next.baseToken = String(body.baseToken).trim();
    if (body.tableId) next.tableId = String(body.tableId).trim();
    if (body.fieldMap) next.fieldMap = { ...(next.fieldMap || {}), ...body.fieldMap };
    if (body.rules) next.rules = { ...(next.rules || {}), ...body.rules };
    if ('token' in body) next.token = String(body.token || '');
    if (body.appId !== undefined) next.appId = String(body.appId || '').trim();
    if (body.appSecret !== undefined) next.appSecret = String(body.appSecret || '').trim();
    writeConfig(next);
    cache.syncedAt = 0; cache.records = []; cache.fields = []; cache.mapping = null;
    return sendJson(res, 200, { ok: true });
  }

  if (p === '/api/records' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body.date) return sendJson(res, 400, { ok: false, message: '请填写日期' });
    try {
      const fields = await listFields(req, cfg);
      const payload = buildPayload(body, cfg, fields);
      const data = await feishu(req, 'POST', `${basePath(cfg)}/records`, { fields: payload });
      const record = { ...body, recordId: data.record?.record_id, overtimeHours: null };
      const computed = computeOvertime(record, cfg.rules);
      if (computed) record.overtimeHours = computed.overtimeHours;
      await syncNow(req).catch(() => {});
      return sendJson(res, 200, { ok: true, record });
    } catch (err) { return sendJson(res, 400, { ok: false, message: err.message, code: err.code }); }
  }

  const recMatch = p.match(/^\/api\/records\/([^/]+)$/);
  if (recMatch && (req.method === 'PATCH' || req.method === 'PUT')) {
    const recordId = decodeURIComponent(recMatch[1]);
    const body = await readBody(req);
    try {
      const fields = await listFields(req, cfg);
      const payload = buildPayload(body, cfg, fields);
      await feishu(req, 'PUT', `${basePath(cfg)}/records/${recordId}`, { fields: payload });
      const record = { ...body, recordId };
      const computed = computeOvertime(record, cfg.rules);
      await syncNow(req).catch(() => {});
      return sendJson(res, 200, { ok: true, record: { ...record, overtimeHours: computed ? computed.overtimeHours : null } });
    } catch (err) { return sendJson(res, 400, { ok: false, message: err.message, code: err.code }); }
  }

  if (recMatch && req.method === 'DELETE') {
    try {
      await feishu(req, 'DELETE', `${basePath(cfg)}/records/${decodeURIComponent(recMatch[1])}`);
      await syncNow(req).catch(() => {});
      return sendJson(res, 200, { ok: true });
    } catch (err) { return sendJson(res, 400, { ok: false, message: err.message, code: err.code }); }
  }

  const filePath = path.join(PUBLIC_DIR, p === '/' ? 'index.html' : decodeURIComponent(p).replace(/^\/+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403).end('forbidden'); return; }
  fs.readFile(filePath, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found'); return; }
    const ext = path.extname(filePath);
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

http.createServer((req, res) => {
  route(req, res).catch((err) => sendJson(res, 500, { ok: false, message: err.message || '服务器内部错误' }));
}).listen(PORT, '0.0.0.0', () => {
  console.log(`[attendance] listening on ${PORT}, auto-sync every ${SYNC_INTERVAL_SEC}s`);
  scheduleSync();
  syncNow(null).then(() => console.log(`[attendance] initial sync ok: ${cache.records.length} records`))
    .catch((err) => console.warn(`[attendance] initial sync failed: ${err.message}`));
});
