// node rec.js <ep> <framesDir>  |  node rec.js <ep> <dir> 1,5,9  (stills)
const {chromium}=require('playwright'),path=require('path');(async()=>{const [,,ep,dir,st,part='0/1']=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.join(__dirname,ep==='1'?'ep1.html':'series.html')+'?ep='+ep+'&th='+(process.env.TH||'a'));await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>READY());await p.evaluate(()=>setT(0));await p.waitForTimeout(1200);
const [pk,pn]=part.split('/').map(Number);if(st&&st!=='all'){for(const t of st.split(',')){await p.evaluate(x=>setT(x),+t);await p.waitForTimeout(120);await p.screenshot({path:`${dir}/st_${ep}_${t}.png`})}}
else{const d=await p.evaluate(()=>DUR);for(let i=0;i<Math.round(d*24);i++){if(i%pn!==pk||(process.env.R&&!process.env.R.split(',').some(r=>{const[a,z]=r.split('-').map(Number);return i>=a&&i<=z})))continue;await p.evaluate(x=>setT(x),i/24);await p.screenshot({path:`${dir}/e${ep}_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92})}}
await b.close()})()
