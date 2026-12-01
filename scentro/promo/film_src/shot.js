const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
 // 1) the real cart on the live site (mobile), 3 perfumes
 const c=await b.newContext({viewport:{width:405,height:720},deviceScaleFactor:2.6667,isMobile:true,hasTouch:true});
 await c.addInitScript(()=>{const d=new Date();localStorage.setItem('scentro_welcome',JSON.stringify(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')))});
 const p=await c.newPage();await p.goto('https://scentrojo.com/#ar',{waitUntil:'networkidle'});await p.waitForTimeout(1200);
 await p.evaluate(()=>{addCart('27');addCart('28');addCart('29');document.querySelector('#cartbtn').click()});await p.waitForTimeout(1500);
 await p.evaluate(()=>document.querySelector('#dbody').scrollTo(0,0));await p.waitForTimeout(500);
 await p.screenshot({path:'cart.png'});
 // 2) text overlays, transparent
 const t=await b.newContext({viewport:{width:1080,height:1920}});const q=await t.newPage();
 const css=`<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cormorant+Garamond:wght@600;700&display=swap" rel="stylesheet"><style>*{margin:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent}body{direction:rtl;text-align:center;font-family:Amiri,serif;color:#2a2016;position:relative}
 .blk{position:absolute;left:0;right:0;top:250px;height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center}
 .a{font:700 84px/1.3 Amiri,serif}.g{color:#9A7326}.big{font:700 170px/1 Amiri,serif;color:#9A7326}.sm{font:400 56px/1.3 Amiri,serif;margin-top:6px;color:#4a3a28}
 .logo{position:absolute;top:150px;left:0;right:0;font:700 46px 'Cormorant Garamond',serif;letter-spacing:.38em;padding-left:.38em;color:#2a2016}.logo:after{content:'';display:block;width:90px;height:2px;background:#B8923F;margin:10px auto 0}</style>`;
 const pages={
  tA:`<div class="logo">SCENTRO</div><div class="blk"><div class="a">عطور مستوحاة من</div><div class="a g">أجمل العطور العالمية</div></div>`,
  tB:`<div class="logo">SCENTRO</div><div class="blk"><div class="big">١٠٠ مل</div><div class="sm">لكل عطر</div></div>`,
  tC:`<div class="logo">SCENTRO</div><div class="blk"><div class="a">٣ عطور</div><div class="a g" style="font-size:120px">٥٠ دينار</div></div>`,
  tD:`<div class="logo">SCENTRO</div><div class="blk"><div class="a">اطلبها من موقعنا</div><div class="sm">الدفع عند الاستلام</div></div>`,
 };
 for(const [k,h] of Object.entries(pages)){await q.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}</head><body>${h}</body></html>`);await q.waitForTimeout(1800);await q.screenshot({path:k+'.png',omitBackground:true})}
 // end card (opaque)
 await q.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}<style>body{background:radial-gradient(900px 800px at 50% 42%,#1d1810,#0a0a0a 70%);color:#F3E7C8;display:flex;flex-direction:column;align-items:center;justify-content:center}.L{font:700 128px 'Cormorant Garamond',serif;letter-spacing:.3em;padding-left:.3em;color:#E6D3A0}.ln{width:170px;height:3px;background:#C8A55B;margin:34px 0 60px}.tg{font:700 80px/1.3 Amiri,serif}.u{margin-top:70px;font:600 58px 'Cormorant Garamond',serif;letter-spacing:.14em;color:#C8A55B;direction:ltr}</style></head><body><div class="L">SCENTRO</div><div class="ln"></div><div class="tg">العطر اللي ما بينتسى</div></body></html>`);await q.waitForTimeout(1800);await q.screenshot({path:'endA.png'});
 await q.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}<style>body{background:transparent}.u{position:absolute;left:0;right:0;top:1140px;font:600 62px 'Cormorant Garamond',serif;letter-spacing:.16em;padding-left:.16em;color:#C8A55B;direction:ltr}</style></head><body><div class="u">scentrojo.com</div></body></html>`);await q.waitForTimeout(1500);await q.screenshot({path:'endB.png',omitBackground:true});
 await b.close()})()
