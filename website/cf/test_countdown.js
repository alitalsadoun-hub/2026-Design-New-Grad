const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:8788';
(async()=>{const b=await chromium.launch();let fail=0;const A=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
 for(const lang of ['en','ar']){const c=await b.newContext({viewport:{width:390,height:844},isMobile:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(l=>{try{localStorage.setItem('scentro_lang',JSON.stringify(l))}catch{}},lang);
  await p.goto(BASE+'/',{waitUntil:'networkidle'});await p.waitForTimeout(2200);
  const r=await p.evaluate(()=>{const b=document.querySelector('#cdbar');return {hidden:b.hidden,txt:b.innerText.replace(/\s+/g,' '),w:!!document.querySelector('.wcd'),s1:document.querySelector('#cdbar .cdt b')&&document.querySelector('#cdbar .cdt span:last-child b').textContent}});
  A(lang+': bar visible with timer',!r.hidden&&/\d\d/.test(r.txt),JSON.stringify(r));
  A(lang+': timer in welcome pop-up',r.w);
  await p.waitForTimeout(2100);const s2=await p.evaluate(()=>document.querySelector('#cdbar .cdt span:last-child b').textContent);A(lang+': seconds tick',s2!==r.s1,r.s1+'->'+s2);
  await p.screenshot({path:'/tmp/claude-0/cd_'+lang+'_pop.png'});
  await p.click('#wcont');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/claude-0/cd_'+lang+'.png'});
  A(lang+': no JS errors',errs.length===0,errs.join('|'));await c.close()}
 await b.close();console.log(fail?'FAILED '+fail:'ALL OK');process.exit(fail?1:0)})();
