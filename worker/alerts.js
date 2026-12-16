// MyCharts — alerte pe server (Cloudflare Worker + D1). Verifică alertele de preț în fiecare minut, cu pagina închisă.
// Starea e în D1 (schema.sql): scrierile sunt atomice, citirile consistente, iar limita gratuită e 100.000 de rânduri scrise pe zi.
// KV vechi (binding KV) e folosit doar o dată, la mutarea datelor în D1 (migrate).
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
const TFM = { '1m': 6e4, '3m': 18e4, '5m': 3e5, '15m': 9e5, '30m': 18e5, '1h': 36e5, '2h': 72e5, '4h': 144e5, '6h': 216e5, '12h': 432e5, '1d': 864e5, '1w': 6048e5 };
const isF = x => x.endsWith('.P'), exOf = x => /^[A-Z]+:/.test(x) ? x.split(':')[0] : 'BINANCE', rawS = x => x.replace(/^[A-Z]+:/, '').replace(/\.P$/, '');
const QU = /(USDT|USDC|FDUSD|BUSD|BTC|ETH|BNB|EUR|TRY|BRL|JPY|USD1|USD)$/;
const pair = (x, sep) => { const r = rawS(x), b = r.replace(QU, ''); return b + sep + r.slice(b.length) };

// Limitele planului gratuit: 50 de cereri externe pe o rulare. Lumânările folosesc cel mult BAR_BUDGET, restul rămân pentru notificări.
// Simbolurile care nu încap într-o rulare sunt verificate la următoarea (cele verificate cel mai demult au prioritate),
// iar CATCHUP bare de 1m acoperă minutele sărite, deci o atingere a prețului nu se pierde, doar întârzie.
const SUB_MAX = 48, BAR_BUDGET = 34, CATCHUP = 16, MAX_USERS = 300, MAX_ALERTS = 200, TEST_GAP = 30e3;
class Budget extends Error { constructor() { super('limita de cereri pe rulare'); this.budget = true } }
function mkFetch() { let n = 0; const f = (u, o) => { if (n >= SUB_MAX) return Promise.reject(new Budget()); n++; return fetch(u, o) }; f.used = () => n; return f }

// intervale suportate de fiecare bursă; lipsa intervalului = bursa e sărită pentru el
const BYI = { '1m': '1', '3m': '3', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '2h': '120', '4h': '240', '6h': '360', '12h': '720', '1d': 'D', '1w': 'W' };
const OKI = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '2h': '2H', '4h': '4H', '6h': '6Hutc', '12h': '12Hutc', '1d': '1Dutc', '1w': '1Wutc' };
const BGS = { '1m': '1min', '3m': '3min', '5m': '5min', '15m': '15min', '30m': '30min', '1h': '1h', '4h': '4h', '6h': '6h', '12h': '12h', '1d': '1day', '1w': '1week' };
const BGF = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '4h': '4H', '6h': '6H', '12h': '12H', '1d': '1D', '1w': '1W' };
const GTI = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1h', '4h': '4h', '1d': '1d', '1w': '7d' };
const CBG = { '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '6h': 21600, '1d': 86400 };
const SRC = {
  BINANCE: (s, f, tf, lim) => f ? `https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=${tf}&limit=${lim}` : `https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=${lim}`,
  BYBIT: (s, f, tf, lim) => `https://api.bybit.com/v5/market/kline?category=${f ? 'linear' : 'spot'}&symbol=${s}&interval=${BYI[tf]}&limit=${lim}`,
  GATE: (s, f, tf, lim, sym) => !GTI[tf] ? null : f ? `https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${pair(sym, '_')}&interval=${GTI[tf]}&limit=${lim}` : `https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${pair(sym, '_')}&interval=${GTI[tf]}&limit=${lim}`,
  OKX: (s, f, tf, lim, sym) => `https://www.okx.com/api/v5/market/candles?instId=${pair(sym, '-')}${f ? '-SWAP' : ''}&bar=${OKI[tf]}&limit=${lim}`,
  BITGET: (s, f, tf, lim) => !(f ? BGF : BGS)[tf] ? null : f ? `https://api.bitget.com/api/v2/mix/market/candles?symbol=${s}&productType=USDT-FUTURES&granularity=${BGF[tf]}&limit=${lim}` : `https://api.bitget.com/api/v2/spot/market/candles?symbol=${s}&granularity=${BGS[tf]}&limit=${lim}`,
  COINBASE: (s, f, tf, lim, sym) => !CBG[tf] ? null : `https://api.exchange.coinbase.com/products/${pair(sym, '-')}/candles?granularity=${CBG[tf]}`,
};
const PARSE = {
  BINANCE: j => j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] })),
  BYBIT: j => j.result.list.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })).reverse(),
  GATE: j => j.map(k => Array.isArray(k) ? { t: k[0] * 1000, o: +k[5], h: +k[3], l: +k[4], c: +k[2] } : { t: k.t * 1000, o: +k.o, h: +k.h, l: +k.l, c: +k.c }),
  OKX: j => j.data.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })).reverse(),
  BITGET: j => j.data.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })).sort((a, b) => a.t - b.t),
  COINBASE: j => j.map(k => ({ t: k[0] * 1000, o: +k[3], h: +k[2], l: +k[1], c: +k[4] })).reverse(),
};
// lumânări -> {bars:[{t,o,h,l,c}] crescător, ex}; începe cu bursa care a mers data trecută (pref), ca să nu irosească cereri pe una care refuză serverul (403/429)
async function bars(sf, sym, tf, lim, pref) {
  const ex = exOf(sym), s = rawS(sym), f = isF(sym);
  const order = [...new Set([pref, ex, 'BYBIT', 'GATE', 'BINANCE', 'OKX', 'BITGET'].filter(x => x && SRC[x]))].filter(x => !(f && x === 'COINBASE'));
  let err;
  for (const e of order) {
    if (e === 'COINBASE' && !s.endsWith('USD') && e !== ex) continue;
    const u = SRC[e](s, f, tf, lim, sym); if (!u) continue;
    try {
      const r = await sf(u, { headers: { 'User-Agent': 'mycharts-alerts' } }); if (!r.ok) throw new Error(e + ' ' + r.status);
      const b = PARSE[e](await r.json()).filter(x => x.t > 0 && isFinite(x.c)).slice(-lim); if (b.length >= Math.min(lim, 2)) return { bars: b, ex: e }; err = new Error(e + ' fără date')
    } catch (x) { if (x.budget) throw x; err = x }
  }
  throw err || new Error('nicio bursă pentru ' + tf)
}

export const SERVER_CONDS = ['cross', 'xup', 'xdn', 'gte', 'lte', 'enter', 'exit', 'inside', 'outside', 'up', 'dn', 'mup', 'mdn'];
const MOV = ['up', 'dn', 'mup', 'mdn'];
// verifică o alertă pe bara de 1m închisă b, cu închiderea anterioară pc; mișcările (up/dn) pe intervalul alertei, față de v0
function test(a, b, pc, v0) {
  const p = a.p, lo = Math.min(p, a.p2 ?? p), hi = Math.max(p, a.p2 ?? p), ins = x => x >= lo && x <= hi, v = b.c;
  switch (a.c) {
    case 'gte': return v >= p; case 'lte': return v <= p;
    case 'xup': return pc < p && b.h >= p; case 'xdn': return pc > p && b.l <= p;
    case 'cross': return (pc < p && b.h >= p) || (pc > p && b.l <= p);
    case 'enter': return !ins(pc) && ins(v); case 'exit': return ins(pc) && !ins(v);
    case 'inside': return ins(v); case 'outside': return !ins(v);
    case 'up': return v0 != null && (v / v0 - 1) * 100 >= p; case 'dn': return v0 != null && (1 - v / v0) * 100 >= p;
    case 'mup': return v0 != null && v - v0 >= p; case 'mdn': return v0 != null && v0 - v >= p
  } return false
}
const fmt = x => String(+(+x).toPrecision(8));
const CN = { cross: 'traversează', xup: 'traversează în sus', xdn: 'traversează în jos', gte: 'mai mare ca', lte: 'mai mic ca', enter: 'intră în canalul', exit: 'iese din canalul', inside: 'în canalul', outside: 'în afara canalului', up: 'crește cu %', dn: 'scade cu %', mup: 'crește cu', mdn: 'scade cu' };
function message(a, b) {
  const V = { ticker: rawS(a.s) + (isF(a.s) ? '.P' : ''), close: b.c, open: b.o, high: b.h, low: b.l, interval: a.tf || '1m', exchange: exOf(a.s), time: new Date(b.t).toISOString(), timenow: new Date().toISOString(), plot_0: b.c };
  const m = a.msg ? a.msg.replace(/\{\{(\w+)\}\}/g, (x, k) => V[k] == null ? x : typeof V[k] === 'number' ? fmt(V[k]) : V[k]) : `${V.ticker} ${CN[a.c] || a.c} ${fmt(a.p)}${a.p2 != null && ['enter', 'exit', 'inside', 'outside'].includes(a.c) ? '–' + fmt(a.p2) : ''} (preț ${fmt(b.c)})`;
  return { title: '⏰ ' + (a.name ? a.name + ' · ' : '') + V.ticker, body: m }
}

// ---- validare: serverul trimite cereri doar spre adrese publice https; datele de notificare au formatul așteptat
function okUrl(u) {
  if (typeof u !== 'string' || u.length > 500) return false;
  try {
    const x = new URL(u), h = x.hostname.toLowerCase();
    return x.protocol === 'https:' && !x.username && !x.password && (!x.port || x.port === '443') && h.includes('.') &&
      !/^[\d.]+$/.test(h) && !h.includes(':') && !h.startsWith('[') && !/(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/.test(h)
  } catch { return false }
}
function cleanNotify(n) {
  n = n && typeof n === 'object' ? n : {}; const o = {};
  if (typeof n.ntfy === 'string' && /^[\w-]{1,64}$/.test(n.ntfy)) o.ntfy = n.ntfy;
  if (typeof n.tg === 'string' && /^\d{4,15}:[\w-]{20,60}$/.test(n.tg)) o.tg = n.tg;
  if (o.tg && (typeof n.tgc === 'string' || typeof n.tgc === 'number') && /^(-?\d{1,20}|@\w{4,40})$/.test(String(n.tgc))) o.tgc = String(n.tgc);
  if (okUrl(n.wh)) o.wh = n.wh;
  return o
}
const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : undefined, num = x => typeof x === 'number' && isFinite(x) ? x : undefined;
function cleanAlert(a) {
  if (!a || (typeof a.id !== 'number' && typeof a.id !== 'string') || String(a.id).length > 64) return null;
  if (typeof a.s !== 'string' || !/^[A-Z0-9]{1,15}:?[A-Z0-9._-]{1,40}$/i.test(a.s) || !SERVER_CONDS.includes(a.c) || num(a.p) == null) return null;
  return { id: a.id, s: a.s, c: a.c, p: a.p, p2: num(a.p2), n: num(a.n) != null ? Math.max(1, Math.min(500, Math.round(a.n))) : undefined, tf: TFM[a.tf] ? a.tf : undefined, trig: ['once', 'every', 'bar', 'close', 'min'].includes(a.trig) ? a.trig : 'once', exp: num(a.exp), name: str(a.name, 200), msg: str(a.msg, 1000), wh: okUrl(a.wh) ? a.wh : undefined }
}

async function notify(sf, n, msgs, whs) {
  if (!msgs.length) return []; const jobs = [], errs = [];
  const title = msgs.length === 1 ? msgs[0].title : `⏰ ${msgs.length} alerte MyCharts`, body = msgs.map(m => (msgs.length > 1 ? m.title.replace('⏰ ', '') + ': ' : '') + m.body).join('\n');
  const go = (name, p) => jobs.push(p.then(r => { if (!r.ok) errs.push(name + ' ' + r.status) }, e => errs.push(name + ' ' + e.message)));
  if (n.ntfy) go('ntfy', sf('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: n.ntfy, title, message: body, tags: ['alarm_clock'], priority: 4, click: 'https://moscvin.github.io/mycharts/' }) }));
  if (n.tg && n.tgc) go('telegram', sf(`https://api.telegram.org/bot${n.tg}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: n.tgc, text: title + '\n' + body }) }));
  for (const [wh, b] of whs) if (okUrl(wh)) go('webhook', sf(wh, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: b, redirect: 'manual' }));
  await Promise.allSettled(jobs); return errs
}

// ---- verificarea din fiecare minut
async function run(env, only) {
  const now = Date.now(), sf = mkFetch(), db = env.DB;
  const sql = 'SELECT a.uid, a.id, a.cfg, a.ct, a.lf, a.fb, u.notify FROM alerts a JOIN users u ON u.uid = a.uid WHERE a.act = 1' + (only ? ' AND a.uid = ?' : '');
  const rows = (await (only ? db.prepare(sql).bind(only) : db.prepare(sql)).all()).results;
  const out = { alerts: rows.length, symbols: 0, fired: [], deferred: [], errors: [], requests: 0 };
  if (!rows.length) return out;
  const W = [], fired = new Map(); // uid -> {notify, msgs, whs}
  const logRow = (uid, a, m) => W.push(db.prepare('INSERT INTO log (uid, t, id, s, m, n) VALUES (?, ?, ?, ?, ?, ?)').bind(uid, now, JSON.stringify(a.id), a.s, m, a.name ?? null));
  const bySym = new Map();
  for (const r of rows) {
    let a; try { a = { ...JSON.parse(r.cfg), uid: r.uid, key: r.id, ct: r.ct, lf: r.lf, fb: r.fb, notify: r.notify } } catch { continue }
    if (a.exp && now > a.exp) { W.push(db.prepare('UPDATE alerts SET act = 0 WHERE uid = ? AND id = ?').bind(a.uid, a.key)); logRow(a.uid, a, 'Alertă expirată'); continue }
    if (!bySym.has(a.s)) bySym.set(a.s, []); bySym.get(a.s).push(a)
  }
  const S = new Map(((await db.prepare('SELECT sym, ex, lb, chk FROM syms WHERE sym IN (SELECT value FROM json_each(?))').bind(JSON.stringify([...bySym.keys()])).all()).results).map(x => [x.sym, x]));
  const order = [...bySym.keys()].sort((x, y) => (S.get(x)?.chk || 0) - (S.get(y)?.chk || 0)); // cele verificate cel mai demult întâi
  const symRow = (sym, ex, lb) => W.push(db.prepare('INSERT INTO syms (sym, ex, lb, chk) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(sym) DO UPDATE SET ex = COALESCE(?2, ex), lb = COALESCE(?3, lb), chk = ?4').bind(sym, ex ?? null, lb ?? null, now));
  for (const sym of order) {
    const AL = bySym.get(sym), st = S.get(sym) || {};
    if (sf.used() >= BAR_BUDGET) { out.deferred.push(sym); continue }
    let r1, mv = {};
    try {
      r1 = await bars(sf, sym, '1m', CATCHUP, st.ex);
      // mișcările (crește/scade cu) au nevoie și de intervalul alertei: câte bare cere fiecare interval
      const need = {}; for (const a of AL) if (MOV.includes(a.c)) { const tf = TFM[a.tf] ? a.tf : '1h'; need[tf] = Math.max(need[tf] || 0, (a.n || 1) + 2 + Math.ceil(CATCHUP * 6e4 / TFM[tf])) }
      for (const [tf, lim] of Object.entries(need)) { try { mv[tf] = (await bars(sf, sym, tf, Math.min(lim, 1000), r1.ex)).bars } catch (e) { if (e.budget) throw e; out.errors.push(sym + ' ' + tf + ': ' + e.message) } }
    } catch (e) { if (e.budget) out.deferred.push(sym); else { out.errors.push(sym + ': ' + e.message); symRow(sym, null, null) } continue }
    out.symbols++;
    const B = r1.bars.filter(b => b.t + 6e4 <= now); // doar barele de 1m închise
    if (B.length < 2) { out.errors.push(sym + ': prea puține bare'); symRow(sym, r1.ex, null); continue }
    const last = B.at(-1).t, from = st.lb ?? last - 1; // barele după ultima verificată (la un simbol nou, doar ultima)
    for (const a of AL) {
      const tf = TFM[a.tf] ? a.tf : '1h', T = mv[tf];
      for (let i = 1; i < B.length; i++) {
        const b = B[i]; if (b.t <= from || b.t + 6e4 <= a.ct) continue; // bara trebuie să se fi închis după crearea alertei
        if (a.trig === 'min' && a.lf && b.t + 6e4 - a.lf < 6e4) continue;
        if (a.trig === 'bar' || a.trig === 'close') { const ms = TFM[a.tf] || 6e4; if (a.fb != null && Math.floor(a.fb / ms) === Math.floor(b.t / ms)) continue }
        let v0; if (MOV.includes(a.c) && T) { const k = T.findLastIndex(x => x.t <= b.t), n = a.n || 1; if (k - n >= 0) v0 = T[k - n].c }
        if (!test(a, b, B[i - 1].c, v0)) continue;
        const msg = message(a, b), u = fired.get(a.uid) || { notify: a.notify, msgs: [], whs: [] }; fired.set(a.uid, u);
        u.msgs.push(msg); const wh = a.wh || safeParse(a.notify).wh; if (wh) u.whs.push([wh, msg.body]);
        W.push(db.prepare('UPDATE alerts SET act = ?, lf = ?, fb = ? WHERE uid = ? AND id = ?').bind(a.trig === 'once' ? 0 : 1, now, b.t, a.uid, a.key));
        logRow(a.uid, a, msg.body); out.fired.push({ uid: a.uid, id: a.id, s: sym });
        break // cel mult o declanșare pe alertă într-o rulare
      }
    }
    symRow(sym, r1.ex, last)
  }
  // la cel mult 200 de intrări în jurnal pe utilizator
  for (const uid of fired.keys()) W.push(db.prepare('DELETE FROM log WHERE uid = ?1 AND rid NOT IN (SELECT rid FROM log WHERE uid = ?1 ORDER BY t DESC, rid DESC LIMIT 200)').bind(uid));
  // întâi salvăm starea (o alertă nu se mai poate declanșa de două ori), apoi trimitem notificările
  if (W.length) await db.batch(W);
  for (const u of fired.values()) { const e = await notify(sf, safeParse(u.notify), u.msgs, u.whs); if (e.length) out.errors.push('notificare: ' + e.join(', ')) }
  out.requests = sf.used(); if (out.errors.length || out.deferred.length) console.log(JSON.stringify(out));
  return out
}
const safeParse = s => { try { return JSON.parse(s) || {} } catch { return {} } };

// mutarea o singură dată a datelor din KV (versiunea veche) în D1
async function migrate(env) {
  if (!env.KV) return;
  const db = env.DB; if (await db.prepare("SELECT v FROM meta WHERE k = 'kv'").first('v')) return;
  const users = (await env.KV.get('users', 'json')) || [], now = Date.now(), W = [];
  for (const uid of users) {
    const u = await env.KV.get('u:' + uid, 'json'); if (!u) continue;
    W.push(db.prepare('INSERT OR IGNORE INTO users (uid, notify, ct) VALUES (?, ?, ?)').bind(uid, JSON.stringify(cleanNotify(u.notify)), now));
    for (const x of u.alerts || []) { const a = cleanAlert(x); if (a) W.push(db.prepare('INSERT OR IGNORE INTO alerts (uid, id, sym, cfg, act, ct, lf, fb) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(uid, JSON.stringify(a.id), a.s, JSON.stringify(a), x.on ? 1 : 0, now, x.lf ?? null, x.lb ?? null)) }
    for (const l of (u.log || []).slice(0, 200).reverse()) W.push(db.prepare('INSERT INTO log (uid, t, id, s, m, n) VALUES (?, ?, ?, ?, ?, ?)').bind(uid, l.t || now, JSON.stringify(l.id ?? null), l.s ?? null, l.m ?? '', l.n ?? null))
  }
  W.push(db.prepare("INSERT INTO meta (k, v) VALUES ('kv', ?)").bind(String(now)));
  await db.batch(W); console.log('migrat din KV: ' + users.length + ' utilizatori')
}

async function sync(env, uid, body) {
  const db = env.DB, now = Date.now(), nt = JSON.stringify(cleanNotify(body.notify));
  const user = await db.prepare('SELECT notify FROM users WHERE uid = ?').bind(uid).first();
  if (!user) { const c = await db.prepare('SELECT COUNT(*) AS n FROM users').first('n'); if (c >= MAX_USERS) return json({ error: 'serverul e plin' }, 503) }
  const inc = (Array.isArray(body.alerts) ? body.alerts : []).map(a => [a, cleanAlert(a)]).filter(x => x[1]).slice(0, MAX_ALERTS);
  const old = new Map(((await db.prepare('SELECT id, cfg, act, lf FROM alerts WHERE uid = ?').bind(uid).all()).results).map(x => [x.id, x]));
  const W = [];
  if (!user) W.push(db.prepare('INSERT INTO users (uid, notify, ct) VALUES (?, ?, ?)').bind(uid, nt, now));
  else if (user.notify !== nt) W.push(db.prepare('UPDATE users SET notify = ? WHERE uid = ?').bind(nt, uid));
  const ids = [];
  for (const [raw, a] of inc) {
    const id = JSON.stringify(a.id), cfg = JSON.stringify(a), o = old.get(id); ids.push(id);
    let act = raw.on ? 1 : 0;
    if (a.exp && now > a.exp) act = 0;
    // serverul a oprit-o (s-a declanșat „o dată”), iar pagina n-a aflat încă: nu o repornim
    if (o && act && !o.act && o.lf && (+raw.lastFire || 0) < o.lf) act = 0;
    if (!o) W.push(db.prepare('INSERT INTO alerts (uid, id, sym, cfg, act, ct) VALUES (?, ?, ?, ?, ?, ?)').bind(uid, id, a.s, cfg, act, now));
    else if (o.cfg !== cfg || o.act !== act) W.push(db.prepare('UPDATE alerts SET sym = ?, cfg = ?, act = ? WHERE uid = ? AND id = ?').bind(a.s, cfg, act, uid, id))
  }
  if ([...old.keys()].some(k => !ids.includes(k))) W.push(db.prepare('DELETE FROM alerts WHERE uid = ? AND id NOT IN (SELECT value FROM json_each(?))').bind(uid, JSON.stringify(ids)));
  if (W.length) await db.batch(W);
  return json({ ok: true, count: inc.length })
}

const DOMIV = { '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400 };
async function marketHist(req, url) {
  const cache = caches.default, key = new Request(url.toString(), { method: 'GET' }), hit = await cache.match(key);
  if (hit) return hit;
  let out, ttl = 60;
  if (url.pathname === '/usdt') {
    // capitalizarea USDT pe zile (DefiLlama), pentru USDT.D = USDT / TOTAL
    const r = await fetch('https://stablecoins.llama.fi/stablecoincharts/all?stablecoin=1', { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) return json({ error: 'DefiLlama ' + r.status }, 502);
    out = (await r.json()).map(x => [+x.date, Math.round(x.totalCirculatingUSD?.peggedUSD || 0)]).filter(x => x[1] > 0); ttl = 3600;
  } else {
    const iv = url.searchParams.get('iv'), s = Math.floor(+url.searchParams.get('s')), e = Math.floor(+url.searchParams.get('e')), g = DOMIV[iv];
    if (!g || !(s > 0) || !(e > s) || (e - s) / g > 2150) return json({ error: 'parametri invalizi' }, 400);
    const r = await fetch(`https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart&interval=${iv}&timeStart=${s}&timeEnd=${e}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const j = await r.json().catch(() => null), q = j?.data?.quotes;
    if (!Array.isArray(q)) return json({ error: 'CoinMarketCap ' + (j?.status?.error_message || r.status) }, 502);
    out = q.map(x => [Math.floor(Date.parse(x.timestamp) / 1000), x.btcDominance, x.ethDominance, Math.round(x.quote?.[0]?.totalMarketCap || 0)]).filter(x => x[3] > 0);
    if (e < Date.now() / 1000 - 2 * g) ttl = 86400; // interval terminat: nu se mai schimbă
  }
  const res = new Response(JSON.stringify(out), { headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + ttl } });
  await cache.put(key, res.clone());
  return res
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(migrate(env).then(() => run(env)).catch(e => console.log('run', e.stack || e.message))) },
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url), uid = url.searchParams.get('uid') || '';
    if (url.pathname === '/') return json({ ok: true, name: 'MyCharts alerts' });
    // istoricul dominanțelor și al capitalizării totale (BTC.D, ETH.D, USDT.D, TOTAL…): CoinMarketCap nu permite cereri direct din browser (CORS)
    if (url.pathname === '/dom' || url.pathname === '/usdt') return marketHist(req, url);
    // rulare manuală: doar cu cheia de administrator (npx wrangler@3 secret put ADMIN)
    if (url.pathname === '/run') { if (!env.ADMIN || url.searchParams.get('key') !== env.ADMIN) return json({ error: 'not found' }, 404); return json(await run(env, uid || undefined)) }
    if (!/^[a-z0-9]{16,40}$/.test(uid)) return json({ error: 'uid invalid' }, 400);
    const db = env.DB;
    // desenele utilizatorului (tot obiectul, ultima scriere câștigă după timpul t), ca să fie la fel pe calculator și pe telefon
    if (url.pathname === '/draw') {
      await db.prepare('CREATE TABLE IF NOT EXISTS draws (uid TEXT PRIMARY KEY, t INTEGER NOT NULL, data TEXT NOT NULL)').run();
      if (req.method === 'POST') {
        if (+(req.headers.get('content-length') || 0) > 2e6) return json({ error: 'prea mare' }, 413);
        const txt = await req.text(); if (txt.length > 2e6) return json({ error: 'prea mare' }, 413);
        const body = safeParse(txt); if (!body || typeof body.t !== 'number' || !body.d || typeof body.d !== 'object') return json({ error: 'json invalid' }, 400);
        const r = await db.prepare('INSERT INTO draws (uid, t, data) VALUES (?1, ?2, ?3) ON CONFLICT(uid) DO UPDATE SET t = ?2, data = ?3 WHERE draws.t < ?2 RETURNING t').bind(uid, body.t, JSON.stringify(body.d)).first();
        if (!r) { const cur = await db.prepare('SELECT t, data FROM draws WHERE uid = ?').bind(uid).first(); return json({ ok: false, t: cur.t, d: safeParse(cur.data) }) }
        return json({ ok: true, t: body.t })
      }
      const cur = await db.prepare('SELECT t, data FROM draws WHERE uid = ?').bind(uid).first();
      return json(cur ? { t: cur.t, d: safeParse(cur.data) } : { t: 0 })
    }
    if (url.pathname === '/sync' && req.method === 'POST') {
      if (+(req.headers.get('content-length') || 0) > 512e3) return json({ error: 'prea mare' }, 413);
      const body = await req.json().catch(() => null); if (!body || typeof body !== 'object') return json({ error: 'json invalid' }, 400);
      return sync(env, uid, body)
    }
    if (url.pathname === '/state') {
      const [al, lg, u] = await db.batch([db.prepare('SELECT id, act, lf FROM alerts WHERE uid = ?').bind(uid), db.prepare('SELECT t, id, s, m, n FROM log WHERE uid = ? ORDER BY t DESC, rid DESC LIMIT 50').bind(uid), db.prepare('SELECT notify FROM users WHERE uid = ?').bind(uid)]);
      const n = safeParse(u.results[0]?.notify);
      return json({ alerts: al.results.map(a => ({ id: safeParse(a.id), on: !!a.act, lf: a.lf ?? undefined })), log: lg.results.map(l => ({ id: safeParse(l.id), s: l.s, m: l.m, n: l.n ?? undefined, t: l.t })), notify: u.results[0] ? { ntfy: n.ntfy, tg: !!n.tg, tgc: n.tgc, wh: n.wh } : {} })
    }
    if (url.pathname === '/test' && req.method === 'POST') {
      // cel mult un test la 30 s pe utilizator, ca serverul să nu poată fi folosit pentru spam
      const r = await db.prepare('UPDATE users SET tt = ?1 WHERE uid = ?2 AND tt < ?3 RETURNING notify').bind(Date.now(), uid, Date.now() - TEST_GAP).first();
      if (!r) return json({ error: 'încearcă din nou peste 30 s' }, 429);
      const n = safeParse(r.notify), e = await notify(mkFetch(), n, [{ title: '⏰ MyCharts', body: 'Test: notificările de pe server funcționează.' }], n.wh ? [[n.wh, 'Test MyCharts']] : []);
      return json({ ok: !e.length, errors: e })
    }
    return json({ error: 'not found' }, 404)
  }
}
