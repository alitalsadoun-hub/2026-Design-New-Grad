// Records a marketing video of the LIVE store (a "customer" buys), inside a 1080x1920 branded frame. Orders are faked locally - nothing is sent to the shop.
// usage: node record.js niche|sel3
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const Engine=require('/home/user/2026-Design-New-Grad/website/concept_v3/engine.js');const Delivery=require('/home/user/2026-Design-New-Grad/website/concept_v3/delivery.js');
const SCN='still',SITE='https://scentrojo.com/',OUT='/tmp/claude-0/promo/'+SCN;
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

 const smooth=(js,ms=900)=>f.evaluate(js).then(()=>sleep(ms));
 const setCap=async h=>{await p.evaluate(h=>{document.getElementById('cap').innerHTML='<span>'+h+'</span>'},h)};
 const shot=async n=>{await sleep(500);await p.screenshot({path:'/tmp/claude-0/promo/'+n+'.png'})};
 // STILL 1: niche + both upsell items, cart totals
 await f.evaluate(()=>{addCart('2');addCart('nmwyurr97');addCart('80');document.querySelector('#cartbtn').click()});await sleep(1200);
 await smooth(()=>{document.querySelector('#dbody').scrollTo({top:0})},300);
 await p.evaluate(()=>{document.getElementById('cap').style.fontSize='50px'});await setCap('عطر <b>Niche</b> بـ<b>٣٠ دينار</b><br>+ خصم <b>٥٠٪</b> على البودي ميست وسبراي الغرف');await shot('still_niche');
 // STILL 2: 3 selective deal
 await f.evaluate(()=>{cart={};saveCart();updateCount();addCart('27');addCart('28');addCart('29');addCart('nmwyurr97');addCart('80');renderDrawer()});await sleep(900);
 await smooth(()=>{document.querySelector('#dbody').scrollTo({top:0})},300);
 await p.evaluate(()=>{document.getElementById('cap').style.fontSize='58px'});await setCap('٣ عطور <b>Selective</b> بـ<b>٥٠ دينار</b> — والثالث <b>مجاناً</b>');await shot('still_sel3');
 await b.close()})().catch(e=>{console.error(e);process.exit(1)});
