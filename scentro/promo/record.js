// Records a marketing video of the LIVE store (a "customer" buys), inside a 1080x1920 branded frame. Orders are faked locally - nothing is sent to the shop.
// usage: node record.js niche|sel3
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const Engine=require('/home/user/2026-Design-New-Grad/website/concept_v3/engine.js');const Delivery=require('/home/user/2026-Design-New-Grad/website/concept_v3/delivery.js');
const SCN=process.argv[2]||'niche',SITE='https://scentrojo.com/',OUT='/tmp/claude-0/promo/'+SCN;
const SC=1.585,PX=219,PY=440; // phone scale and position inside the 1080x1920 canvas
const WRAP=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cormorant+Garamond:wght@500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;overflow:clip}body{background:radial-gradient(900px 700px at 50% 30%,#FBF7EE,#EFE5D2 70%,#E6D8BC);font-family:'IBM Plex Sans Arabic',sans-serif;position:relative}
#logo{position:absolute;top:128px;left:0;right:0;text-align:center;font:700 64px 'Cormorant Garamond',serif;letter-spacing:.34em;color:#111;padding-left:.34em}
#logo:after{content:'';display:block;width:120px;height:3px;background:#C8A55B;margin:14px auto 0}
#cap{position:absolute;top:262px;left:60px;right:60px;height:150px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 58px/1.3 Amiri,serif;color:#111;transition:opacity .35s,transform .35s}
#cap b{color:#8E6A1F}#cap span{display:block}
#phone{position:absolute;left:${PX-14}px;top:${PY-14}px;width:${Math.round(405*SC)+28}px;height:${Math.round(720*SC)+28}px;border-radius:66px;background:#111;box-shadow:0 40px 80px rgba(60,40,10,.35),0 0 0 3px #C8A55B inset}
#scr{direction:ltr;position:absolute;left:14px;top:14px;width:${Math.round(405*SC)}px;height:${Math.round(720*SC)}px;border-radius:52px;overflow:clip;background:#F8F4EC}
#scr iframe{width:405px;height:720px;border:0;transform:scale(${SC});transform-origin:0 0;display:block}
#tap{position:absolute;width:74px;height:74px;margin:-37px 0 0 -37px;border-radius:50%;background:rgba(200,165,91,.55);border:3px solid #fff;box-shadow:0 6px 18px rgba(0,0,0,.3);opacity:0;left:540px;top:1200px;transition:left .5s cubic-bezier(.4,0,.2,1),top .5s cubic-bezier(.4,0,.2,1),opacity .25s,transform .15s;z-index:9;pointer-events:none}
#tap.down{transform:scale(.75);background:rgba(200,165,91,.9)}
#end{position:absolute;inset:0;background:radial-gradient(900px 800px at 50% 40%,#1b1b1b,#0b0b0b);color:#F3E7C8;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;opacity:0;transition:opacity .7s;z-index:20;pointer-events:none}
#end .l{font:700 120px 'Cormorant Garamond',serif;letter-spacing:.3em;padding-left:.3em}#end .g{width:160px;height:3px;background:#C8A55B;margin:30px 0 56px}
#end .h{font:700 74px/1.35 Amiri,serif;max-width:900px}#end .u{margin-top:60px;font:600 54px 'Inter',sans-serif;letter-spacing:.04em;color:#D2B36B;direction:ltr}#end .s{margin-top:34px;font:400 40px 'IBM Plex Sans Arabic';opacity:.8}
</style></head><body><div id="logo">SCENTRO</div><div id="cap"></div><div id="phone"><div id="scr"><iframe id="f" src="${SITE}#ar"></iframe></div></div><div id="tap"></div>
<div id="end"><div class="l">SCENTRO</div><div class="g"></div><div class="h" id="eh"></div><div class="u">scentrojo.com</div><div class="s" id="es"></div></div></body></html>`;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 fs.writeFileSync(OUT+'_wrap.html',WRAP);
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 await c.addInitScript(()=>{if(location.hostname==='scentrojo.com'){const d=new Date();localStorage.setItem('scentro_welcome',JSON.stringify(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')));try{localStorage.removeItem('scentro_cart')}catch{}}});
 const store=await (await fetch(SITE+'api/store')).json();
 // fake order endpoint: priced with the real rules, nothing is stored or sent
 await c.route('**/api/order',async route=>{const b=JSON.parse(route.request().postData()||'{}'),cu=b.customer||{};const q=Engine.price(b.cart,{products:store.products,rules:store.rules,code:'',deliveryFee:Delivery.fee(store.delivery,cu.gov==='Amman',Delivery.perfumes(b.cart,store.products)),used:store.uses||{}});
  route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,no:'SC-48213',at:new Date().toISOString(),status:'new',customer:{...cu,phone:'962'+String(cu.phone||'').replace(/^0/,'')},lines:q.lines.map(l=>({pid:l.pid,qty:l.qty,net:l.net})),gifts:q.gifts,applied:q.applied.map(a=>({name:a.name,amount:a.amount})),subtotal:q.subtotal,discount:q.discount,delivery:q.delivery,total:q.total,code:''})})});
 await c.route(/^https:\/\/scentrojo\.com\/(#.*)?$/,async route=>{const r=await route.fetch();const h={...r.headers()};delete h['x-frame-options'];delete h['content-security-policy'];route.fulfill({response:r,headers:h})});
 const p=await c.newPage();await p.goto('file://'+OUT+'_wrap.html');
 const fr=p.frame({url:/scentrojo/});const F=async()=>{let f=p.frames().find(x=>/scentrojo\.com/.test(x.url()));while(!f){await sleep(200);f=p.frames().find(x=>/scentrojo\.com/.test(x.url()))}return f};
 console.log('frame found');const f=await F();await f.waitForLoadState('networkidle');console.log('loaded');await f.waitForSelector('.cat[data-col=niche]',{state:'attached'});await sleep(1500);
 // ---- screencast
 const cdp=await c.newCDPSession(p);const frames=[];let firstWall=0;const EV=[];cdp.on('Page.screencastFrame',e=>{if(!firstWall)firstWall=Date.now();frames.push({d:e.data,t:e.metadata.timestamp});cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1080,maxHeight:1920,everyNthFrame:1});
 const cap=async(h,hold=0)=>{console.log('cap',h.slice(0,20));await p.evaluate(h=>{const e=document.getElementById('cap');e.style.opacity=0;e.style.transform='translateY(10px)';setTimeout(()=>{e.innerHTML='<span>'+h+'</span>';e.style.opacity=1;e.style.transform='none'},300)},h);await sleep(450+hold)};
 const dot=async(x,y)=>{await p.evaluate(([x,y])=>{const t=document.getElementById('tap');t.style.left=x+'px';t.style.top=y+'px';t.style.opacity=1},[x,y]);await sleep(560)};
 const rect=l=>l.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 const tap=async(sel,{scroll=true,after=700}={})=>{const l=f.locator(sel).first();
  if(scroll){const inV=await l.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>100&&r.bottom<innerHeight-130&&r.left>=0&&r.right<=innerWidth});if(!inV){await l.evaluate(e=>e.scrollIntoView({behavior:'smooth',block:'center',inline:'center'}));await sleep(1200)}}
  let r=await rect(l);for(let i=0;i<30;i++){await sleep(150);const r2=await rect(l);if(Math.abs(r2.y-r.y)<0.5&&Math.abs(r2.x-r.x)<0.5){r=r2;break}r=r2}
  const X=PX+(r.x+r.w/2)*SC,Y=PY+(r.y+r.h/2)*SC;await dot(X,Y);
  await p.evaluate(()=>document.getElementById('tap').classList.add('down'));await sleep(140);await p.mouse.click(X,Y);EV.push([Date.now(),'click']);await p.evaluate(()=>document.getElementById('tap').classList.remove('down'));if(process.env.DBG){global.n=(global.n||0)+1;await sleep(300);await p.screenshot({path:`${OUT}_dbg${global.n}.png`})}await sleep(after)};
 const hide=()=>p.evaluate(()=>{document.getElementById('tap').style.opacity=0});
 const smooth=(js,ms=900)=>f.evaluate(js).then(()=>sleep(ms)).catch(async e=>{await p.screenshot({path:OUT+'_err.png'});console.log('CART',await f.evaluate(()=>JSON.stringify(cart)));throw e});
 const type=async(sel,txt)=>{const l=f.locator(sel).first();await tap(sel,{after:250});EV.push([Date.now(),'type',txt.length]);await p.keyboard.type(txt,{delay:55});await sleep(300)};
 const T=()=>f.evaluate(()=>document.querySelector('#dfoot').innerText.replace(/\n/g,' | '));

 const checkout=async()=>{
  await hide();await smooth(()=>{document.querySelector('#dbody').scrollTo({top:0,behavior:'smooth'})},600);
  await cap('والتوصيل داخل عمّان <b>٣ دنانير</b> فقط',1000);
  await tap('#go',{scroll:false,after:700});
  await cap('عبّي بياناتك والدفع <b>عند الاستلام</b>');
  await type('input[name=n]','أحمد');await type('input[name=p]','0790000000');await type('input[name=z]',SCN==='niche'?'جبل عمان':'الجبيهة');
  await hide();await sleep(300);await tap('#pl',{scroll:false,after:300});EV.push([Date.now()+150,'done']);await hide();
  await cap('تم! طلبك صار عنّا',1700)};
 const upsell=async()=>{await cap('مع أي عطر: خصم <b>٥٠٪</b> على البودي ميست ومعطّرات الجو',300);
  await smooth(()=>{document.querySelector('.upsell').scrollIntoView({behavior:'smooth',block:'center'})},800);
  await tap('.upsell [data-up="nmwyurr97"]',{after:600});
  await tap('.upsell [data-up="80"]',{after:900});await hide();
  await smooth(()=>{document.querySelector('#dbody').scrollTo({top:99999,behavior:'smooth'})},900);await sleep(1500)};
 if(SCN==='niche'){
  await cap('عطر <b>Niche</b> من سنترو بـ<b>٣٠ دينار</b> فقط',900);
  await smooth(()=>{document.querySelector('.cats').scrollIntoView({behavior:'smooth',block:'center'})},900);
  await tap('.cat[data-col=niche]',{after:1500});
  await cap('تصفّح عطور <b>Niche</b> واختر اللي يعجبك');
  await smooth(()=>{document.querySelector('#best').scrollIntoView({behavior:'smooth',block:'start'})},700);
  for(let k=0;k<3;k++){await smooth(()=>{window.scrollBy({top:430,behavior:'smooth'})},650)}
  await smooth(()=>{document.querySelector('#best').scrollIntoView({behavior:'smooth',block:'start'})},1000);
  await cap('اختار عطرك المفضّل واضغط <b>أضف للسلة</b>');
  await tap('#best article.card:nth-of-type(3) [data-add]',{after:700});
  await tap('#cartbtn',{after:1000});
  await upsell();await checkout();
 }
 if(SCN==='sel3'){
  await cap('٣ عطور <b>١٠٠ مل</b> مستوحاة من أجمل العطور العالمية — <b>٥٠ دينار</b>',900);
  await smooth(()=>{document.querySelector('.cats').scrollIntoView({behavior:'smooth',block:'center'})},900);
  await tap('.cat[data-col=selective]',{after:1500});
  await cap('تصفّح العطور واختر اللي يعجبك');
  await smooth(()=>{document.querySelector('#best').scrollIntoView({behavior:'smooth',block:'start'})},700);
  for(let k=0;k<4;k++){await smooth(()=>{window.scrollBy({top:430,behavior:'smooth'})},650)}
  await smooth(()=>{document.querySelector('#best').scrollIntoView({behavior:'smooth',block:'start'})},1100);
  await cap('اشترِ عطرين... والثالث <b>مجاناً</b>');
  for(const i of [1,2,3])await tap(`#best article.card:nth-of-type(${i}) [data-add]`,{after:500});
  await tap('#cartbtn',{after:1000});
  await cap('الثالث مجاناً — يظهر تلقائياً بالسلة',0);await hide();await smooth(()=>{document.querySelector('#dbody').scrollTo({top:0,behavior:'smooth'})},400);await sleep(1300);
  await upsell();await checkout();
 }
 await hide();
 const endH={niche:'عطرك بانتظارك.<br>اطلب الآن من الموقع',sel3:'٣ عطور بـ٥٠ دينار.<br>اطلب الآن من الموقع'}[SCN],endS='الدفع عند الاستلام · التوصيل لكل الأردن';
 await p.evaluate(([h,s])=>{document.getElementById('eh').innerHTML=h;document.getElementById('es').textContent=s;document.getElementById('end').style.opacity=1},[endH,endS]);await sleep(2600);
 await cdp.send('Page.stopScreencast');await b.close();
 // ---- frames -> mp4
 fs.rmSync(OUT+'_frames',{recursive:true,force:true});fs.mkdirSync(OUT+'_frames');let list='';
 frames.forEach((fm,i)=>{const fn=`${OUT}_frames/f${String(i).padStart(5,'0')}.jpg`;fs.writeFileSync(fn,Buffer.from(fm.d,'base64'));const dur=i<frames.length-1?Math.max(0.01,frames[i+1].t-fm.t):1.5;list+=`file '${fn}'\nduration ${dur.toFixed(4)}\n`});
 list+=`file '${OUT}_frames/f${String(frames.length-1).padStart(5,'0')}.jpg'\n`;fs.writeFileSync(OUT+'_list.txt',list);
 cp.execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i ${OUT}_list.txt -vf "fps=30,format=yuv420p" -c:v libx264 -crf 17 -preset medium -movflags +faststart ${OUT}_video.mp4`);
 fs.writeFileSync(OUT+'_events.json',JSON.stringify(EV.map(e=>[(e[0]-firstWall)/1000,...e.slice(1)])));
 console.log('frames',frames.length,'duration',((frames[frames.length-1].t-frames[0].t)).toFixed(1)+'s')})().catch(e=>{console.error(e);process.exit(1)});
