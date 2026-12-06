// Anonymous usage statistics: daily COUNTS only (what people look at). No names, no IPs, no cookies, no visitor ids are stored.
// Written by the storefront (POST /api/track), read by the dashboard (GET /api/admin/stats). The table creates itself the first time it is needed.
import { loadProductsReal, packagesCfg } from './store.js';
const TYPES = new Set(['v', 'src', 'dev', 'lang', 'pg', 'pv', 'add', 'cart', 'co', 'col', 'gen', 'search', 'popup', 'wa', 'pkg']);
const FIXED = { v: ['all'], dev: ['mobile', 'desktop'], lang: ['ar', 'en'], cart: ['open'], co: ['start'], gen: ['all', 'her', 'him', 'unisex'], col: ['all', 'niche', 'selective', 'mist', 'room'] };
const CAPS = { search: 400, src: 60, pg: 40, popup: 20, wa: 20, pkg: 30 }; // distinct keys per day, so nobody can fill the database
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|pingdom|uptime/i;
const day = (ms = Date.now()) => new Date(ms + 3 * 3600e3).toISOString().slice(0, 10); // Jordan time (UTC+3)
let ready = false, ids = null, idsAt = 0;

async function ensure(env) {
  if (ready) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, t TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,t,k))').run();
  await env.DB.prepare('DELETE FROM stats WHERE day<?').bind(day(Date.now() - 400 * 864e5)).run();
  ready = true;
}
async function productIds(env) {
  if (ids && Date.now() - idsAt < 300e3) return ids;
  ids = new Set((await env.DB.prepare('SELECT id FROM products').all()).results.map(r => r.id)); idsAt = Date.now(); return ids;
}

export async function trackEvents(req, env) {
  if (BOT.test(req.headers.get('user-agent') || '')) return;
  let text = ''; try { text = await req.text(); } catch { return; }
  if (!text || text.length > 3000) return;
  let list; try { list = JSON.parse(text); } catch { return; }
  if (!Array.isArray(list)) return;
  await ensure(env);
  const d = day(), pids = await productIds(env), stmts = [];
  let counts = null;
  for (const e of list.slice(0, 20)) {
    if (!Array.isArray(e)) continue;
    const t = String(e[0]); let k = String(e[1] == null ? '' : e[1]).trim().slice(0, 40);
    if (!TYPES.has(t)) continue;
    if (t === 'pv' || t === 'add') { if (!pids.has(k)) continue; }
    else if (FIXED[t]) { if (!FIXED[t].includes(k)) continue; }
    else { if (!/^[\p{L}\p{N} _.:\-]{1,40}$/u.test(k)) continue; if (t === 'search' || t === 'src') k = k.toLowerCase(); }
    if (CAPS[t]) {
      if (!counts) { counts = {}; (await env.DB.prepare("SELECT t,COUNT(*) c FROM stats WHERE day=? AND t IN ('search','src','pg','popup','wa','pkg') GROUP BY t").bind(d).all()).results.forEach(r => counts[r.t] = r.c); }
      if ((counts[t] || 0) >= CAPS[t]) continue;
    }
    stmts.push(env.DB.prepare('INSERT INTO stats(day,t,k,n) VALUES(?,?,?,1) ON CONFLICT(day,t,k) DO UPDATE SET n=n+1').bind(d, t, k));
  }
  if (stmts.length) await env.DB.batch(stmts);
}

// everything the Insights tab shows, for the last `days` days (today included)
export async function report(env, days) {
  await ensure(env);
  const n = [1, 7, 30, 90].includes(days) ? days : 7, since = day(Date.now() - (n - 1) * 864e5);
  const rows = (await env.DB.prepare('SELECT day,t,k,n FROM stats WHERE day>=?').bind(since).all()).results;
  const by = {}, perDay = {};
  for (const r of rows) {
    (by[r.t] = by[r.t] || {})[r.k] = (by[r.t][r.k] || 0) + r.n;
    if (['v', 'pv', 'add', 'co'].includes(r.t)) { const x = perDay[r.day] = perDay[r.day] || { day: r.day, v: 0, pv: 0, add: 0, co: 0 }; x[r.t] += r.n; }
  }
  const sum = t => Object.values(by[t] || {}).reduce((a, b) => a + b, 0);
  const top = (t, lim = 15) => Object.entries(by[t] || {}).sort((a, b) => b[1] - a[1]).slice(0, lim).map(([k, c]) => ({ k, n: c }));
  const series = []; for (let i = n - 1; i >= 0; i--) { const dd = day(Date.now() - i * 864e5); series.push(perDay[dd] || { day: dd, v: 0, pv: 0, add: 0, co: 0 }); }
  // orders in the same period (cancelled ones do not count)
  const sinceIso = new Date(since + 'T00:00:00+03:00').toISOString();
  const orders = (await env.DB.prepare("SELECT data FROM orders WHERE at>=? AND status!='cancelled'").bind(sinceIso).all()).results.map(r => JSON.parse(r.data));
  const sold = {}, offers = {}; let revenue = 0;
  for (const o of orders) {
    revenue += +o.total || 0;
    for (const l of o.lines || []) sold[l.pid] = (sold[l.pid] || 0) + (+l.qty || 0);
    for (const g of o.gifts || []) sold[g.pid] = (sold[g.pid] || 0) + 1;
    for (const a of o.applied || []) { const x = offers[a.name] = offers[a.name] || { name: a.name, uses: 0, amount: 0 }; x.uses++; x.amount += +a.amount || 0; }
  }
  const pk = await packagesCfg(env);
  const prods = Object.values(await loadProductsReal(env, { all: true })).map(p => ({
    id: p.id, name: p.name, collection: p.collection, stock: p.stock, hidden: p.hidden,
    pv: (by.pv || {})[p.id] || 0, add: (by.add || {})[p.id] || 0, sold: sold[p.id] || 0
  }));
  return {
    ok: true, days: n, since, series,
    totals: { visits: sum('v'), views: sum('pv'), adds: sum('add'), carts: sum('cart'), checkouts: sum('co'), orders: orders.length, revenue: Math.round(revenue * 100) / 100 },
    products: prods, offers: Object.values(offers).sort((a, b) => b.uses - a.uses),
    popup: by.popup || {}, pkgs: top('pkg', 20).map(x => ({ ...x, name: (pk.find(q => q.id === x.k) || {}).name || x.k })), pages: top('pg', 30), cols: top('col'), gens: top('gen'), searches: top('search', 20), sources: top('src'), devices: top('dev'), langs: top('lang'), wa: top('wa')
  };
}
