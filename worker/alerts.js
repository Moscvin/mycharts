// MyCharts — alerte pe server (Cloudflare Worker). Verifică alertele de preț în fiecare minut, cu pagina închisă.
// KV: "users" = listă de uid; "u:<uid>" = {alerts, notify, log}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
const TFM = { '1m': 6e4, '3m': 18e4, '5m': 3e5, '15m': 9e5, '30m': 18e5, '1h': 36e5, '2h': 72e5, '4h': 144e5, '6h': 216e5, '12h': 432e5, '1d': 864e5, '1w': 6048e5 };
const isF = x => x.endsWith('.P'), exOf = x => /^[A-Z]+:/.test(x) ? x.split(':')[0] : 'BINANCE', rawS = x => x.replace(/^[A-Z]+:/, '').replace(/\.P$/, '');
const QU = /(USDT|USDC|FDUSD|BUSD|BTC|ETH|BNB|EUR|TRY|BRL|JPY|USD1|USD)$/;
const pair = (x, sep) => { const r = rawS(x), b = r.replace(QU, ''); return b + sep + r.slice(b.length) };
const J = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'mycharts-alerts' } }); if (!r.ok) throw new Error(u.split('?')[0] + ' ' + r.status); return r.json() };
// lumânări -> [{t,o,h,l,c}] crescător; dacă bursa refuză serverul (403/429), încearcă aceeași monedă pe alte burse
const by = (j) => j.result.list.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })).reverse();
const SRC = {
  BINANCE: (s, f, tf, lim) => f ? `https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=${tf}&limit=${lim}` : `https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=${lim}`,
  BYBIT: (s, f, tf, lim) => `https://api.bybit.com/v5/market/kline?category=${f ? 'linear' : 'spot'}&symbol=${s}&interval=${BYI[tf]}&limit=${lim}`,
  GATE: (s, f, tf, lim, sym) => f ? `https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${pair(sym, '_')}&interval=${tf}&limit=${lim}` : `https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${pair(sym, '_')}&interval=${tf}&limit=${lim}`,
  OKX: (s, f, tf, lim, sym) => `https://www.okx.com/api/v5/market/candles?instId=${pair(sym, '-')}${f ? '-SWAP' : ''}&bar=${OKI[tf]}&limit=${lim}`,
  BITGET: (s, f, tf, lim) => f ? `https://api.bitget.com/api/v2/mix/market/candles?symbol=${s}&productType=USDT-FUTURES&granularity=${BGF[tf]}&limit=${lim}` : `https://api.bitget.com/api/v2/spot/market/candles?symbol=${s}&granularity=${BGS[tf]}&limit=${lim}`,
  COINBASE: (s, f, tf, lim, sym) => `https://api.exchange.coinbase.com/products/${pair(sym, '-')}/candles?granularity=${TFM[tf] / 1000}`,
};
const PARSE = {
  BINANCE: j => j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] })), BYBIT: by,
  GATE: j => j.map(k => Array.isArray(k) ? { t: k[0] * 1000, o: +k[5], h: +k[3], l: +k[4], c: +k[2] } : { t: k.t * 1000, o: +k.o, h: +k.h, l: +k.l, c: +k.c }),
  OKX: j => j.data.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })).reverse(),
  BITGET: j => j.data.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })).sort((a, b) => a.t - b.t),
  COINBASE: j => j.map(k => ({ t: k[0] * 1000, o: +k[3], h: +k[2], l: +k[1], c: +k[4] })).reverse(),
};
async function bars(sym, tf, lim) {
  const ex = exOf(sym), s = rawS(sym), f = isF(sym);
  const order = [ex, ...['BYBIT', 'GATE', 'BINANCE', 'OKX', 'BITGET'].filter(x => x !== ex)].filter(x => !(f && x === 'COINBASE'));
  let err;
  for (const e of order) {
    if (e === 'COINBASE' && !s.endsWith('USD') && e !== ex) continue;
    try { const j = await J(SRC[e](s, f, tf, lim, sym)); const r = PARSE[e](j).slice(-lim); if (r.length >= Math.min(lim, 2)) return r; err = new Error(e + ' fără date') } catch (x) { err = x }
  }
  throw err
}
const BYI = { '1m': '1', '3m': '3', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '2h': '120', '4h': '240', '6h': '360', '12h': '720', '1d': 'D', '1w': 'W' };
const OKI = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '2h': '2H', '4h': '4H', '6h': '6Hutc', '12h': '12Hutc', '1d': '1Dutc', '1w': '1Wutc' };
const BGS = { '1m': '1min', '5m': '5min', '15m': '15min', '30m': '30min', '1h': '1h', '4h': '4h', '6h': '6h', '12h': '12h', '1d': '1day', '1w': '1week' };
const BGF = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '4h': '4H', '6h': '6H', '12h': '12H', '1d': '1D', '1w': '1W' };
export const SERVER_CONDS = ['cross', 'xup', 'xdn', 'gte', 'lte', 'enter', 'exit', 'inside', 'outside', 'up', 'dn', 'mup', 'mdn'];
// verifică o alertă pe bara de 1m închisă b, cu închiderea anterioară pc; mișcările (up/dn) pe intervalul alertei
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
async function notify(n, msgs, whs) {
  if (!msgs.length) return; const jobs = [];
  const title = msgs.length === 1 ? msgs[0].title : `⏰ ${msgs.length} alerte MyCharts`, body = msgs.map(m => (msgs.length > 1 ? m.title.replace('⏰ ', '') + ': ' : '') + m.body).join('\n');
  if (n.ntfy) jobs.push(fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: n.ntfy, title, message: body, tags: ['alarm_clock'], priority: 4, click: 'https://moscvin.github.io/mycharts/' }) }).then(r => r.ok || console.log('ntfy', r.status)));
  if (n.tg && n.tgc) jobs.push(fetch(`https://api.telegram.org/bot${n.tg}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: n.tgc, text: title + '\n' + body }) }).then(r => r.ok || console.log('tg', r.status)));
  for (const [wh, b] of whs) jobs.push(fetch(wh, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: b }).catch(e => console.log('wh', e.message)));
  await Promise.allSettled(jobs)
}
async function run(env, uidOnly) {
  const users = uidOnly ? [uidOnly] : (await env.KV.get('users', 'json')) || [];
  const now = Date.now(), cache = {}, out = [];
  const get = (s, tf, lim) => { const k = s + '|' + tf + '|' + lim; return cache[k] ??= bars(s, tf, lim).catch(e => ({ err: e.message })) };
  for (const uid of users) {
    const u = await env.KV.get('u:' + uid, 'json'); if (!u) continue; let ch = false; const msgs = [], whs = [];
    for (const a of u.alerts || []) {
      if (!a.on) continue;
      if (a.exp && now > a.exp) { a.on = false; ch = true; u.log.unshift({ id: a.id, s: a.s, m: 'Alertă expirată', t: now }); continue }
      const B = await get(a.s, '1m', 3); if (B.err || B.length < 3) { out.push({ uid, s: a.s, err: B.err || 'fără date' }); continue }
      const b = B.at(-2), pc = B.at(-3).c; // bara de 1m închisă și închiderea dinainte
      if (a.lb && a.lb >= b.t) continue;
      let v0; if (['up', 'dn', 'mup', 'mdn'].includes(a.c)) { const n = a.n || 1, tf = TFM[a.tf] ? a.tf : '1h'; const T = await get(a.s, tf, n + 2); if (!T.err && T.length > n) v0 = T.at(-1 - n).c }
      if (a.trig === 'min' && a.lf && now - a.lf < 6e4) continue;
      if (a.trig === 'bar' || a.trig === 'close') { const ms = TFM[a.tf] || 6e4; if (a.lf && Math.floor(a.lf / ms) === Math.floor(b.t / ms)) continue }
      if (!test(a, b, pc, v0)) continue;
      const msg = message(a, b); msgs.push(msg); const wh = a.wh || u.notify?.wh; if (wh) whs.push([wh, msg.body]);
      a.lf = now; a.lb = b.t; if (a.trig === 'once') a.on = false; ch = true;
      u.log.unshift({ id: a.id, s: a.s, m: msg.body, n: a.name, t: now }); out.push({ uid, fired: a.id, s: a.s })
    }
    await notify(u.notify || {}, msgs, whs);
    if (ch) { u.log = u.log.slice(0, 200); u.v = (u.v || 0) + 1; await env.KV.put('u:' + uid, JSON.stringify(u)) }
  }
  return out
}
export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(run(env)) },
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url), uid = url.searchParams.get('uid') || '';
    if (url.pathname === '/') return json({ ok: true, name: 'MyCharts alerts' });
    if (!/^[a-z0-9]{16,40}$/.test(uid)) return json({ error: 'uid invalid' }, 400);
    const key = 'u:' + uid;
    if (url.pathname === '/sync' && req.method === 'POST') {
      const body = await req.json(); const old = (await env.KV.get(key, 'json')) || { log: [] };
      const keep = new Map((old.alerts || []).map(a => [a.id, a]));
      const alerts = (body.alerts || []).filter(a => a && a.id && SERVER_CONDS.includes(a.c) && typeof a.p === 'number').slice(0, 200).map(a => { const o = keep.get(a.id); return { ...a, lf: o?.lf, lb: o?.lb } });
      const u = { alerts, notify: body.notify || {}, log: old.log || [], v: (old.v || 0) + 1 };
      await env.KV.put(key, JSON.stringify(u));
      const users = (await env.KV.get('users', 'json')) || []; if (alerts.length && !users.includes(uid)) { users.push(uid); await env.KV.put('users', JSON.stringify(users)) }
      if (!alerts.length && users.includes(uid)) await env.KV.put('users', JSON.stringify(users.filter(x => x !== uid)));
      return json({ ok: true, count: alerts.length })
    }
    if (url.pathname === '/state') { const u = (await env.KV.get(key, 'json')) || { alerts: [], log: [] }; return json({ alerts: u.alerts.map(a => ({ id: a.id, on: a.on, lf: a.lf })), log: u.log.slice(0, 50), notify: u.notify ? { ntfy: u.notify.ntfy, tg: !!u.notify.tg, tgc: u.notify.tgc, wh: u.notify.wh } : {} }) }
    if (url.pathname === '/test' && req.method === 'POST') { const u = (await env.KV.get(key, 'json')) || {}; await notify(u.notify || {}, [{ title: '⏰ MyCharts', body: 'Test: notificările de pe server funcționează.' }], u.notify?.wh ? [[u.notify.wh, 'Test MyCharts']] : []); return json({ ok: true }) }
    if (url.pathname === '/run') return json(await run(env, uid));
    return json({ error: 'not found' }, 404)
  }
}
