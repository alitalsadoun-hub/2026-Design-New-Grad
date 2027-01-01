// Any 3 Selective for 60 JOD, repeating (6 for 120), asked by the owner on 1 Jan 2027. Replaces sets60: both on at once would discount a set's bottles twice.
// usage: node any3selective60.js [--apply] [--local]     (no --apply: only prints the current offers)
const cp = require('child_process'); const APPLY = process.argv.includes('--apply'), LOCAL = process.argv.includes('--local');
const API = 'https://api.cloudflare.com/client/v4/accounts/35b4aa5bf1b0886b5b4313e13f17441d/d1/database/656f4268-c6d4-488b-80c6-91330adba758/query';
const sql = q => {
  if (LOCAL) { const r = cp.spawnSync('npx', ['wrangler', 'd1', 'execute', 'scentro-db', '--local', '--json', '--command', q], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(r.stdout).at(-1).results; }
  const d = JSON.parse(cp.spawnSync('curl', ['-s', '-m', '60', '-X', 'POST', API, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { encoding: 'utf8', input: JSON.stringify({ sql: q }) }).stdout); if (!d.success) throw new Error(JSON.stringify(d.errors)); return d.result.at(-1).results;
};
const RULE = { id: 'sel3for60', name: 'Any 3 Selective for 60 JOD', nameAr: 'أي ٣ عطور Selective بـ٦٠ دينار', headline: 'Any 3 Selective for 60 JOD', headlineAr: 'أي ٣ عطور Selective بـ٦٠ دينار', sub: 'Instead of 75 JOD. Mix any scents you like', subAr: 'بدل ٧٥ دينار، واختار العطور اللي بتحبها', type: 'bundle', qty: 3, price: 60, repeat: true, active: true, stackable: true, priority: 0, scope: { type: 'collection', value: 'selective' } };
const show = () => console.log(sql('SELECT data FROM rules ORDER BY pos').map(r => { const d = JSON.parse(r.data); return `${d.id} ${d.type} ${d.active ? 'on' : 'off'}`; }).join(' | '));
show(); if (APPLY) { sql(`INSERT OR REPLACE INTO rules(id,data,uses,pos) VALUES('sel3for60','${JSON.stringify(RULE).replace(/'/g, "''")}',0,(SELECT COALESCE(MAX(pos),0)+1 FROM rules)); UPDATE rules SET data=json_set(data,'$.active',json('false')) WHERE id='sets60'`); show(); }
