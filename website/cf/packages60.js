// Ready-made Selective sets (Packages tab) for 60 JOD each, asked by the owner on 1 Jan 2027. Run AFTER deploy.js (the page and server must know the "package" offer type).
// usage: node packages60.js [--apply] [--local]     (no --apply: only prints the current offers)
const cp = require('child_process'); const APPLY = process.argv.includes('--apply'), LOCAL = process.argv.includes('--local');
const API = 'https://api.cloudflare.com/client/v4/accounts/35b4aa5bf1b0886b5b4313e13f17441d/d1/database/656f4268-c6d4-488b-80c6-91330adba758/query';
const sql = q => {
  if (LOCAL) { const r = cp.spawnSync('npx', ['wrangler', 'd1', 'execute', 'scentro-db', '--local', '--json', '--command', q], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(r.stdout).at(-1).results; }
  const d = JSON.parse(cp.spawnSync('curl', ['-s', '-m', '60', '-X', 'POST', API, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { encoding: 'utf8', input: JSON.stringify({ sql: q }) }).stdout); if (!d.success) throw new Error(JSON.stringify(d.errors)); return d.result.at(-1).results;
};
const RULE = { id: 'sets60', name: 'Ready-made set for 60 JOD', nameAr: 'باقة جاهزة بـ٦٠ دينار', type: 'package', price: 60, active: true, stackable: true, priority: 0, scope: { type: 'collection', value: 'selective' } };
const show = () => console.log(sql('SELECT data,uses FROM rules ORDER BY pos').map(r => { const d = JSON.parse(r.data); return `${d.id} ${d.type} ${d.active ? 'on' : 'off'}`; }).join(' | '));
show(); if (APPLY) { sql(`INSERT OR REPLACE INTO rules(id,data,uses,pos) VALUES('sets60','${JSON.stringify(RULE).replace(/'/g, "''")}',0,(SELECT COALESCE(MAX(pos),0)+1 FROM rules))`); show(); }
