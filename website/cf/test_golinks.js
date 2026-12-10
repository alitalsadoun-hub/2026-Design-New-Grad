// direct links: /?go=selective|niche|mist|room|her|him|unisex|packages  (+ &s=code is counted as the source)
const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:8788';
(async()=>{const b=await chromium.launch();let fail=0;const A=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
 for(const [go,exp] of [['selective',{c:'selective',g:'all'}],['niche',{c:'niche',g:'all'}],['mist',{c:'mist',g:'all'}],['her',{c:'all',g:'her'}],['him',{c:'all',g:'him'}],['unisex',{c:'all',g:'unisex'}]]){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(BASE+'/?go='+go+'&s=cold',{waitUntil:'networkidle'});await p.waitForTimeout(2200);
  const r=await p.evaluate(()=>({c:colV,g:genV,y:scrollY,top:document.querySelector('#shop').getBoundingClientRect().top,welcome:document.querySelector('#welcome').classList.contains('on'),cards:document.querySelectorAll('#best .card').length}));
  A('go='+go+' opens the shop on '+exp.c+'/'+exp.g,r.c===exp.c&&r.g===exp.g&&r.cards>0,JSON.stringify(r));
  A('go='+go+': scrolled to the shop and no welcome pop-up',r.y>300&&Math.abs(r.top)<200&&!r.welcome,JSON.stringify(r));
  A('go='+go+': no JS errors',errs.length===0,errs.join('|'));await c.close()}
 const c=await b.newContext({viewport:{width:390,height:844},isMobile:true});const p=await c.newPage();await p.goto(BASE+'/?go=packages&s=cold',{waitUntil:'networkidle'});await p.waitForTimeout(2200);
 A('go=packages scrolls to the packages section',await p.evaluate(()=>{const e=document.querySelector('#packages');return !!e&&Math.abs(e.getBoundingClientRect().top)<200}));await c.close();
 const c2=await b.newContext({viewport:{width:390,height:844},isMobile:true});const p2=await c2.newPage();await p2.goto(BASE+'/?go=bogus',{waitUntil:'networkidle'});await p2.waitForTimeout(2000);
 A('unknown go= is ignored (normal home page, welcome pop-up appears)',await p2.evaluate(()=>colV==='all'&&scrollY<50));await c2.close();
 await b.close();console.log(fail?'FAILED '+fail:'ALL OK');process.exit(fail?1:0)})();
