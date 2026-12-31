// New Year 2027 prices, as asked by the owner (not before 1 Jan 2027, 00:00 Amman):
//   niche 45 JOD (the regular price stays struck through next to it), selective 25 JOD, no niche pop-up, no "3 Selective for 50", free delivery ONLY with promo code 2027 and at least one niche/selective perfume in the cart.
// usage: node newyear2027.js            -> shows the current live values and the plan, changes nothing
//        node newyear2027.js --apply    -> saves a backup file, then applies   (add --local for the local test database)
// Live mode goes through the Cloudflare REST API; the environment adds the Authorization header (same as deploy.js).
const fs = require('fs'), cp = require('child_process');
const APPLY = process.argv.includes('--apply'), LOCAL = process.argv.includes('--local');
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || '35b4aa5bf1b0886b5b4313e13f17441d', API = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database`;
const curl = (args, input) => { const r = cp.spawnSync('curl', ['-s', '-m', '60', ...args], { encoding: 'utf8', input, maxBuffer: 1 << 27 }); try { return JSON.parse(r.stdout); } catch { throw new Error('bad answer: ' + r.stdout.slice(0, 200) + r.stderr.slice(0, 200)); } };
let dbId;
const sql = q => {
  if (LOCAL) { const r = cp.spawnSync('npx', ['wrangler', 'd1', 'execute', 'scentro-db', '--local', '--json', '--command', q], { encoding: 'utf8', maxBuffer: 1 << 27 }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(r.stdout).at(-1).results; }
  if (!dbId) { const l = curl([`${API}?name=scentro-db`]); dbId = (l.result || []).find(d => d.name === 'scentro-db')?.uuid; if (!dbId) throw new Error('database not found: ' + JSON.stringify(l.errors)); }
  const d = curl(['-X', 'POST', `${API}/${dbId}/query`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], JSON.stringify({ sql: q }));
  if (!d.success) throw new Error(JSON.stringify(d.errors)); return d.result.at(-1).results;
};
const RULE = { id: 'free2027', name: 'Free delivery with any perfume (code 2027)', nameAr: 'توصيل مجاني مع أي عطر (كود 2027)', type: 'free_delivery', code: '2027', minSpend: 0, active: true, stackable: true, priority: 3, scope: { type: 'all' }, requires: [{ type: 'collection', value: 'niche' }, { type: 'collection', value: 'selective' }] };
const COL = "json_extract(data,'$.collection')";
const state = () => ({ products: sql(`SELECT id,json_extract(data,'$.name') name,${COL} col,price,was,stock,hidden FROM products WHERE ${COL} IN ('niche','selective') ORDER BY pos`), rules: sql('SELECT id,data,uses,pos FROM rules ORDER BY pos'), popup: sql("SELECT * FROM settings WHERE k LIKE 'popup_%'") });
const show = s => { for (const c of ['niche', 'selective']) { const g = {}; s.products.filter(p => p.col === c).forEach(p => { const k = `price ${p.price}, was ${p.was}`; (g[k] = g[k] || []).push(p.name); }); console.log(c, Object.entries(g).map(([k, v]) => `\n   ${k}: ${v.length} (${v.slice(0, 4).join(', ')}${v.length > 4 ? '…' : ''})`).join('')); } console.log('active offers:', s.rules.map(r => JSON.parse(r.data)).filter(r => r.active).map(r => r.id).join(', ')); console.log('popup:', JSON.stringify(s.popup)); };
const before = state(); console.log('--- now'); show(before);
if (!APPLY) process.exit(0);
if (!LOCAL && Date.now() < Date.parse('2027-01-01T00:00:00+03:00')) { console.log('REFUSED: it is not midnight in Amman yet'); process.exit(1); }
const f = `/tmp/scentro_before_${Date.now()}.json`; fs.writeFileSync(f, JSON.stringify(before, null, 1)); console.log('backup:', f);
const q = v => "'" + String(v).replace(/'/g, "''") + "'";
sql([
  `UPDATE products SET price=45 WHERE ${COL}='niche'`,
  `UPDATE products SET price=25 WHERE ${COL}='selective'`,
  "UPDATE rules SET data=json_set(data,'$.active',json('false')) WHERE id='sel3for2'",
  `INSERT OR REPLACE INTO rules(id,data,uses,pos) VALUES(${q(RULE.id)},${q(JSON.stringify(RULE))},0,(SELECT COALESCE(MAX(pos),0)+1 FROM rules))`,
  // the New Year picture replaces the old niche pop-up, for one week
  "INSERT OR REPLACE INTO settings(k,v) VALUES('popup_on','1'),('popup_kind','greet'),('popup_code','2027'),('popup_end','2027-01-07')",
].join(';'));
console.log('--- after'); show(state());
