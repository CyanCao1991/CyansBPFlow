'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 5173);
const MOCK = process.env.MOCK === '1';
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const CONFIG_PATH = path.join(DATA_DIR, 'config.json');
const OFFSET = 8 * 3600 * 1000; // Asia/Shanghai
const FEISHU = 'https://open.feishu.cn/open-apis';

const DEFAULT_CONFIG = {
  baseToken: 'Eu75bCNHFaHgtKsV0iXcH1UWnS4',
  tableId: 'tblgaBe9Ns31p2IZ',
  fieldMap: { date: '', inTime: '', outTime: '', overtime: '', note: '', person: '' },
  rules: {
    endTime: '18:00',
    lunchMinutes: 60,
    minOvertime: 15,
    workdays: [1, 2, 3, 4, 5],
    weekendDeductLunch: false,
  },
};

/* ---------------- config ---------------- */

function readConfig() {
  try {
    const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    return {
      ...DEFAULT_CONFIG,
      ...raw,
      fieldMap: { ...DEFAULT_CONFIG.fieldMap, ...(raw.fieldMap || {}) },
      rules: { ...DEFAULT_CONFIG.rules, ...(raw.rules || {}) },
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }
}

function writeConfig(next) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf8');
}

/* ---------------- time helpers ---------------- */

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

function cellMs(v) {
  if (v == null) return null;
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) {
    for (const item of v) {
      const ms = cellMs(item);
      if (ms) return ms;
    }
    return null;
  }
  if (typeof v === 'object') {
    if (typeof v.value === 'number') return v.value;
    if ('value' in v) return cellMs(v.value);
    return null;
  }
  const s = String(v).trim();
  if (/^\d{10,13}$/.test(s)) return Number(s.length === 10 ? Number(s) * 1000 : Number(s));
  const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) {
    const date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    const time = m[4] ? `${pad(m[4])}:${m[5]}` : '00:00';
    return msFromLocal(date, time);
  }
  const t = s.match(/^(\d{1,2}):(\d{2})$/);
  if (t) return msFromLocal('1970-01-01', `${pad(t[1])}:${t[2]}`);
  return null;
}

/* ---------------- field detection ---------------- */

const FIELD_TYPE_NAME = {
  1: '多行文本', 2: '数字', 3: '单选', 4: '多选', 5: '日期', 7: '复选框', 11: '人员',
  13: '电话', 15: '超链接', 17: '附件', 18: '关联', 20: '公式', 21: '双向关联', 22: '地理位置',
  23: '群聊', 1001: '创建时间', 1002: '最后更新时间', 1003: '创建人', 1004: '修改人', 1005: '自动编号',
};

const READONLY_TYPES = new Set([20, 1001, 1002, 1003, 1004, 1005]);

const MATCHERS = {
  date: [/日期/, /date/i, /哪天/, /当天/, /^日$/],
  inTime: [/上班/, /签到/, /到岗/, /开始/, /入场/, /in\b/i, /clock.?in/i, /start/i],
  outTime: [/下班/, /签退/, /离岗/, /结束/, /退场/, /out\b/i, /clock.?out/i, /end/i],
  overtime: [/加班/, /overtime/i, /时长/, /超时/],
  note: [/备注/, /说明/, /事由/, /remark/i, /note/i, /memo/i],
  person: [/姓名/, /人员/, /员工/, /名字/, /name/i],
};

function autoMap(fields) {
  const map = { date: '', inTime: '', outTime: '', overtime: '', note: '', person: '' };
  const taken = new Set();
  const pick = (key) => {
    for (const re of MATCHERS[key]) {
      for (const f of fields) {
        if (taken.has(f.fieldId)) continue;
        if (re.test(f.fieldName)) {
          taken.add(f.fieldId);
          map[key] = f.fieldName;
          return;
        }
      }
    }
  };
  ['inTime', 'outTime', 'date', 'overtime', 'note', 'person'].forEach(pick);
  if (!map.date) {
    const dt = fields.find((f) => f.type === 5 && !taken.has(f.fieldId));
    if (dt) {
      map.date = dt.fieldName;
      taken.add(dt.fieldId);
    }
  }
  return map;
}

/* ---------------- feishu client ---------------- */

let tokenState = { token: '', source: '' };

function resolveToken(req) {
  const header = req?.headers?.['x-feishu-token'];
  if (header) return { token: header, source: 'header' };
  const cfg = readConfig();
  if (cfg.token) return { token: cfg.token, source: 'config' };
  if (process.env.LARKSUITE_CLI_USER_ACCESS_TOKEN) {
    return { token: process.env.LARKSUITE_CLI_USER_ACCESS_TOKEN, source: 'env' };
  }
  return { token: '', source: 'none' };
}

class FeishuError extends Error {
  constructor(message, code, detail) {
    super(message);
    this.code = code;
    this.detail = detail;
  }
}

function friendly(code, msg) {
  if (code === 91403 || code === 1254302) return '无权访问该多维表格（请确认表已共享给当前飞书账号，且应用权限已开启）';
  if (code === 1254005) return '多维表格或数据表不存在，请检查链接';
  if (code === 99991663 || code === 99991661) return '飞书访问令牌失效，请在「设置」中更新 token';
  return msg || `飞书接口返回错误码 ${code}`;
}

async function feishu(req, method, apiPath, body) {
  const { token } = resolveToken(req);
  if (!token) throw new FeishuError('缺少飞书访问令牌', 'no-token');
  const res = await fetch(FEISHU + apiPath, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (json.code !== 0) {
    throw new FeishuError(friendly(json.code, json.msg), json.code, json);
  }
  return json.data;
}

function basePath(cfg) {
  return `/bitable/v1/apps/${cfg.baseToken}/tables/${cfg.tableId}`;
}

async function listFields(req, cfg) {
  const out = [];
  let pageToken = '';
  do {
    const q = `?page_size=100${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`;
    const data = await feishu(req, 'GET', `${basePath(cfg)}/fields${q}`);
    for (const f of data.items || []) {
      out.push({ fieldId: f.field_id, fieldName: f.field_name, type: f.type, typeName: FIELD_TYPE_NAME[f.type] || `类型${f.type}` });
    }
    pageToken = data.has_more ? data.page_token : '';
  } while (pageToken);
  return out;
}

async function listRecords(req, cfg, fields) {
  const items = [];
  let pageToken = '';
  do {
    const data = await feishu(req, 'POST', `${basePath(cfg)}/records/search?page_size=500`, {
      automatic_fields: false,
      ...(pageToken ? { page_token: pageToken } : {}),
    });
    for (const r of data.items || []) items.push(r);
    pageToken = data.has_more ? data.page_token : '';
  } while (pageToken);
  return items.map((r) => normalizeRecord(r, cfg, fields));
}

function normalizeRecord(r, cfg, fields) {
  const map = cfg.fieldMap;
  const byName = new Map(fields.map((f) => [f.fieldName, f]));
  const get = (name) => (name ? r.fields?.[name] : undefined);

  const dateField = byName.get(map.date);
  const inField = byName.get(map.inTime);
  const outField = byName.get(map.outTime);

  let date = '';
  let inTime = '';
  let outTime = '';

  if (dateField) {
    if (dateField.type === 5 || dateField.type === 1001 || dateField.type === 1002) {
      const ms = cellMs(get(map.date));
      if (ms) date = localParts(ms).date;
    } else {
      const txt = cellText(get(map.date));
      const m = txt.match(/(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})/);
      if (m) date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
      else {
        const ms = cellMs(get(map.date));
        if (ms) date = localParts(ms).date;
      }
    }
  }
  if (inField) {
    if (inField.type === 5) {
      const ms = cellMs(get(map.inTime));
      if (ms) {
        inTime = localParts(ms).time;
        if (!date) date = localParts(ms).date;
      }
    } else {
      inTime = normalizeTimeText(cellText(get(map.inTime)));
    }
  }
  if (outField) {
    if (outField.type === 5) {
      const ms = cellMs(get(map.outTime));
      if (ms) outTime = localParts(ms).time;
      // 下班时间早于上班时间时可能是次日，仍取时间部分
    } else {
      outTime = normalizeTimeText(cellText(get(map.outTime)));
    }
  }

  return {
    recordId: r.record_id,
    date,
    inTime,
    outTime,
    note: cellText(get(map.note)),
    person: cellText(get(map.person)),
    overtimeRaw: map.overtime ? cellText(get(map.overtime)) : '',
  };
}

function normalizeTimeText(txt) {
  if (!txt) return '';
  const m = String(txt).match(/(\d{1,2}):(\d{2})/);
  if (m) return `${pad(m[1])}:${m[2]}`;
  const ms = cellMs(txt);
  if (ms) return localParts(ms).time;
  return '';
}

function buildPayload(input, cfg, fields) {
  const byName = new Map(fields.map((f) => [f.fieldName, f]));
  const payload = {};
  const put = (name, value, kind) => {
    if (!name) return;
    const f = byName.get(name);
    if (!f || READONLY_TYPES.has(f.type)) return;
    if (value === '' || value == null) {
      payload[name] = f.type === 5 ? null : '';
      return;
    }
    if (kind === 'date') {
      payload[name] = f.type === 5 ? msFromLocal(value, '00:00') : value;
    } else if (kind === 'time') {
      if (f.type === 5) {
        payload[name] = msFromLocal(input.date, value);
      } else {
        payload[name] = value;
      }
    } else if (kind === 'number') {
      payload[name] = Number(value);
    } else {
      payload[name] = String(value);
    }
  };
  put(cfg.fieldMap.date, input.date, 'date');
  put(cfg.fieldMap.inTime, input.inTime, 'time');
  put(cfg.fieldMap.outTime, input.outTime, 'time');
  put(cfg.fieldMap.note, input.note, 'text');
  if (input.overtimeHours != null && input.overtimeHours !== '') {
    const f = byName.get(cfg.fieldMap.overtime);
    if (f && f.type === 2) put(cfg.fieldMap.overtime, input.overtimeHours, 'number');
  }
  if (!Object.keys(payload).length) {
    throw new FeishuError('未映射任何可写字段，请先在「设置」中完成字段映射', 'no-mapping');
  }
  return payload;
}

/* ---------------- mock store ---------------- */

const mockStore = (() => {
  const fields = [
    { fieldId: 'fldDate', fieldName: '日期', type: 5, typeName: '日期' },
    { fieldId: 'fldIn', fieldName: '上班时间', type: 5, typeName: '日期' },
    { fieldId: 'fldOut', fieldName: '下班时间', type: 5, typeName: '日期' },
    { fieldId: 'fldNote', fieldName: '备注', type: 1, typeName: '多行文本' },
    { fieldId: 'fldOt', fieldName: '加班时长', type: 2, typeName: '数字' },
  ];
  const records = [];
  const today = new Date(Date.now() + OFFSET);
  for (let i = 45; i >= 1; i--) {
    const dt = new Date(today.getTime() - i * 86400000);
    const dow = dt.getUTCDay();
    if (dow === 0 && i % 3 === 0) continue;
    const date = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
    const weekend = dow === 0 || dow === 6;
    const inTime = weekend ? `${9 + (i % 2)}:${i % 2 ? '40' : '10'}` : `09:0${i % 6}`;
    const outHour = weekend ? 15 + (i % 3) : 18 + Math.min(3, (i * 7) % 4);
    const outTime = `${pad(outHour)}:${pad((i * 13) % 60)}`;
    records.push({
      recordId: `mock_${i}`,
      date, inTime, outTime,
      note: weekend ? '周末值班' : i % 7 === 0 ? '版本发布' : '',
      person: '曹青',
      overtimeRaw: '',
    });
  }
  return { fields, records, seq: 100 };
})();

/* ---------------- http helpers ---------------- */

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) reject(new Error('payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('invalid json'));
      }
    });
    req.on('error', reject);
  });
}

function computeOvertime(record, rules) {
  if (!record.inTime || !record.outTime) return null;
  const toMin = (t) => {
    const [h, m] = String(t).split(':').map(Number);
    return h * 60 + m;
  };
  const inMin = toMin(record.inTime);
  let outMin = toMin(record.outTime);
  if (outMin <= inMin) outMin += 24 * 60;
  const weekday = new Date(`${record.date}T00:00:00+08:00`).getDay();
  const isWorkday = rules.workdays.includes(weekday);
  const endMin = toMin(rules.endTime || '18:00');
  let overtime = 0;
  let worked = outMin - inMin;
  if (isWorkday) {
    overtime = Math.max(0, outMin - endMin);
  } else {
    overtime = worked - (rules.weekendDeductLunch ? Number(rules.lunchMinutes || 0) : 0);
  }
  overtime = Math.max(0, overtime);
  if (overtime < Number(rules.minOvertime || 0)) overtime = 0;
  return { overtime, worked, isWorkday };
}

/* ---------------- routes ---------------- */

async function handleState(req, res, cfg) {
  if (MOCK) {
    return sendJson(res, 200, {
      ok: true,
      mock: true,
      connection: { ok: true, message: '演示模式（MOCK=1）：数据来自本地模拟，不会写入飞书' },
      fields: mockStore.fields,
      mapping: {
        date: cfg.fieldMap.date || '日期',
        inTime: cfg.fieldMap.inTime || '上班时间',
        outTime: cfg.fieldMap.outTime || '下班时间',
        note: cfg.fieldMap.note || '备注',
        overtime: cfg.fieldMap.overtime || '加班时长',
        person: cfg.fieldMap.person || '',
      },
      rules: cfg.rules,
      base: { baseToken: cfg.baseToken, tableId: cfg.tableId },
      tokenSource: 'mock',
      records: mockStore.records,
    });
  }
  try {
    const fields = await listFields(req, cfg);
    const mapping = {
      ...cfg.fieldMap,
      ...Object.fromEntries(Object.entries(autoMap(fields)).filter(([k, v]) => v && !cfg.fieldMap[k])),
    };
    const effective = { ...cfg, fieldMap: mapping };
    const records = await listRecords(req, effective, fields);
    const hasToken = !!resolveToken(req).token;
    return sendJson(res, 200, {
      ok: true,
      connection: {
        ok: true,
        message: hasToken ? '已连接多维表格' : '已连接',
      },
      fields,
      mapping,
      rules: cfg.rules,
      base: { baseToken: cfg.baseToken, tableId: cfg.tableId },
      tokenSource: resolveToken(req).source,
      records,
    });
  } catch (err) {
    return sendJson(res, 200, {
      ok: false,
      connection: { ok: false, code: err.code, message: err.message },
      fields: [],
      mapping: cfg.fieldMap,
      rules: cfg.rules,
      base: { baseToken: cfg.baseToken, tableId: cfg.tableId },
      tokenSource: resolveToken(req).source,
      records: [],
    });
  }
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const cfg = readConfig();
  const p = url.pathname;

  if (p === '/api/state' && req.method === 'GET') return handleState(req, res, cfg);

  if (p === '/api/settings' && req.method === 'PUT') {
    const body = await readBody(req);
    const next = {
      ...cfg,
      ...(body.baseToken ? { baseToken: String(body.baseToken).trim() } : {}),
      ...(body.tableId ? { tableId: String(body.tableId).trim() } : {}),
      ...(body.fieldMap ? { fieldMap: { ...cfg.fieldMap, ...body.fieldMap } } : {}),
      ...(body.rules ? { rules: { ...cfg.rules, ...body.rules } } : {}),
      ...('token' in body ? { token: String(body.token || '') } : {}),
    };
    writeConfig(next);
    return sendJson(res, 200, { ok: true, config: { ...next, token: next.token ? '***' : '' } });
  }

  if (p === '/api/records' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body.date) return sendJson(res, 400, { ok: false, message: '请填写日期' });
    if (MOCK) {
      const rec = {
        recordId: `mock_${mockStore.seq++}`,
        date: body.date,
        inTime: body.inTime || '',
        outTime: body.outTime || '',
        note: body.note || '',
        person: '曹青',
        overtimeRaw: '',
      };
      mockStore.records.push(rec);
      return sendJson(res, 200, { ok: true, record: rec });
    }
    try {
      const fields = await listFields(req, cfg);
      const payload = buildPayload(body, cfg, fields);
      const data = await feishu(req, 'POST', `${basePath(cfg)}/records`, { fields: payload });
      return sendJson(res, 200, {
        ok: true,
        record: { recordId: data.record?.record_id, date: body.date, inTime: body.inTime || '', outTime: body.outTime || '', note: body.note || '' },
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, message: err.message, code: err.code });
    }
  }

  const recMatch = p.match(/^\/api\/records\/([^/]+)$/);
  if (recMatch && (req.method === 'PATCH' || req.method === 'PUT')) {
    const recordId = decodeURIComponent(recMatch[1]);
    const body = await readBody(req);
    if (MOCK) {
      const rec = mockStore.records.find((r) => r.recordId === recordId);
      if (!rec) return sendJson(res, 404, { ok: false, message: '记录不存在' });
      Object.assign(rec, {
        date: body.date ?? rec.date,
        inTime: body.inTime ?? rec.inTime,
        outTime: body.outTime ?? rec.outTime,
        note: body.note ?? rec.note,
      });
      return sendJson(res, 200, { ok: true, record: rec });
    }
    try {
      const fields = await listFields(req, cfg);
      const payload = buildPayload({ ...body }, cfg, fields);
      await feishu(req, 'PUT', `${basePath(cfg)}/records/${recordId}`, { fields: payload });
      return sendJson(res, 200, {
        ok: true,
        record: { recordId, date: body.date, inTime: body.inTime || '', outTime: body.outTime || '', note: body.note || '' },
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, message: err.message, code: err.code });
    }
  }

  if (recMatch && req.method === 'DELETE') {
    const recordId = decodeURIComponent(recMatch[1]);
    if (MOCK) {
      const idx = mockStore.records.findIndex((r) => r.recordId === recordId);
      if (idx >= 0) mockStore.records.splice(idx, 1);
      return sendJson(res, 200, { ok: true });
    }
    try {
      await feishu(req, 'DELETE', `${basePath(cfg)}/records/${recordId}`);
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 400, { ok: false, message: err.message, code: err.code });
    }
  }

  if (p === '/api/compute' && req.method === 'POST') {
    const body = await readBody(req);
    return sendJson(res, 200, { ok: true, result: computeOvertime(body.record || {}, { ...cfg.rules, ...(body.rules || {}) }) });
  }

  // static
  const filePath = path.join(PUBLIC_DIR, p === '/' ? 'index.html' : p.replace(/^\/+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found');
      return;
    }
    const ext = path.extname(filePath);
    const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' }[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

http
  .createServer((req, res) => {
    route(req, res).catch((err) => {
      sendJson(res, 500, { ok: false, message: err.message || '服务器内部错误' });
    });
  })
  .listen(PORT, () => {
    console.log(`[attendance] http://localhost:${PORT}  mock=${MOCK}`);
  });
