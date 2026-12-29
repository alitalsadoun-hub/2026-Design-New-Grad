const {chromium}=require('playwright');const [,,v,mode]=process.argv;const fs=require('fs');
(async()=>{const b=await chromium.launch();const N=mode==='still'?1:2,fps=30,d=`/tmp/w/f_${v}`;fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d);
const ts=mode==='still'?[0,1.2,2.45,3.6,5.2,7,8.6,9.6,11.5].map((t,i)=>[i,t]):[...Array(13*fps)].map((_,i)=>[i,i/fps]);
await Promise.all([...Array(N)].map(async(_,w)=>{const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/build_niche_last_days.html?v='+v);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1000);if(!w)console.log(await p.evaluate(()=>[...document.fonts].filter(f=>f.status=='loaded').map(f=>f.family+f.weight+f.style).join()));
for(const [i,t] of ts.filter(x=>x[0]%N==w)){await p.evaluate(t=>setT(t),t);await p.screenshot({path:`${d}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}}));await b.close()})()
