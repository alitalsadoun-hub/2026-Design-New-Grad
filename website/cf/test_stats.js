// Insights: anonymous counters written by the storefront, read by the dashboard.
const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:8788',AT=process.env.AT||'testtoken123456',PW=process.env.PW||'test-password-123';
const track=(b,ua)=>fetch(BASE+'/api/track',{method:'POST',headers:{'content-type':'text/plain',...(ua?{'user-agent':ua}:{})},body:typeof b==='string'?b:JSON.stringify(b)});
(async()=>{let fail=0;const A=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
 const lg=await fetch(BASE+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json','x-admin':AT},body:JSON.stringify({password:PW})});const ck=lg.headers.get('set-cookie').split(';')[0];
 const adm=(p,m,b)=>fetch(BASE+'/api/admin/'+p,{method:m||'GET',headers:{'content-type':'application/json',cookie:ck,'x-admin':AT},body:b&&JSON.stringify(b)}).then(r=>r.json());
 const st=async(d=30)=>adm('stats?days='+d);
 const pr=(await adm('products')).products;const ids=Object.keys(pr);const sel=Object.values(pr).filter(p=>p.collection==='selective'&&p.stock>5);const P1=sel[0].id,P2=sel[1].id;
 const before=await st();const row=(d,id)=>d.products.find(p=>p.id===id);
 // 1) events are counted
 let r=await track([['v','all'],['src','instagram'],['dev','mobile'],['lang','ar'],['pv',P1],['pv',P1],['pv',P2],['add',P1],['cart','open'],['co','start'],['col','niche'],['gen','her'],['pg','home'],['pg','finder-use'],['search','vanilla'],['popup','shown'],['popup','go-niche'],['wa','float']]);
 A('track answers 204 and never errors',r.status===204);
 let d=await st();
 A('visits +1',d.totals.visits===before.totals.visits+1);
 A('views +3 (2 for one perfume, 1 for another)',d.totals.views===before.totals.views+3&&row(d,P1).pv===row(before,P1).pv+2&&row(d,P2).pv===row(before,P2).pv+1);
 A('added to cart +1 on the right perfume',d.totals.adds===before.totals.adds+1&&row(d,P1).add===row(before,P1).add+1);
 A('cart / checkout counted',d.totals.carts===before.totals.carts+1&&d.totals.checkouts===before.totals.checkouts+1);
 A('source, device, language, collection, page, search, pop-up, whatsapp all listed',['instagram'].every(k=>d.sources.some(x=>x.k===k))&&d.devices.some(x=>x.k==='mobile')&&d.langs.some(x=>x.k==='ar')&&d.cols.some(x=>x.k==='niche')&&d.pages.some(x=>x.k==='finder-use')&&d.searches.some(x=>x.k==='vanilla')&&d.popup.shown>=1&&d.wa.some(x=>x.k==='float'));
 // 2) junk is refused
 const t0=(await st()).totals;
 await track([['pv','no-such-perfume'],['bogus','x'],['dev','toaster'],['pg','<script>alert(1)</script>'],['search','a'.repeat(200)],['v','other']]);
 await track('not json');await track(JSON.stringify([['pv',P1]]).padEnd(5000,' '));await track({a:1});
 let t1=(await st()).totals;A('unknown perfume, unknown type, bad keys, bad JSON and oversized bodies are ignored',JSON.stringify(t0)===JSON.stringify(t1),JSON.stringify([t0,t1]));
 await track([['v','all'],['pv',P1]],'Mozilla/5.0 (compatible; Googlebot/2.1)');
 t1=(await st()).totals;A('search-engine bots are not counted',t1.visits===t0.visits&&t1.views===t0.views);
 // 3) only the signed-in owner can read the numbers
 const anon=await fetch(BASE+'/api/admin/stats?days=7',{headers:{'x-admin':AT}});A('statistics are private (no session -> 401)',anon.status===401);
 const nothing=await fetch(BASE+'/api/admin/stats?days=7');A('...and invisible without the dashboard token (404)',nothing.status===404);
 // 4) sold quantities and offers come from real orders
 const cust={name:'Stats Test',phone:'0795551234',gov:'Amman',address:'Abdoun'};
 const o=await fetch(BASE+'/api/order',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cart:{[P1]:1},customer:cust})}).then(x=>x.json());
 d=await st();A('an order shows up as sold and in the order count',o.ok&&row(d,P1).sold===row(before,P1).sold+1&&d.totals.orders===before.totals.orders+1&&d.totals.revenue>before.totals.revenue);
 await adm('orders/'+o.no,'PUT',{status:'cancelled'});d=await st();A('a cancelled order stops counting',d.totals.orders===before.totals.orders&&row(d,P1).sold===row(before,P1).sold);
 // 5) the storefront really sends events, and never for the owner
 const b=await chromium.launch();
 const seen=async(owner)=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c.addInitScript(([o])=>{const d=new Date();localStorage.setItem('scentro_welcome',JSON.stringify(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')));if(o)localStorage.setItem('scentro_owner','1')},[owner]);
  const evs=[];await c.route('**/api/track',async rt=>{try{evs.push(...JSON.parse(rt.request().postData()))}catch{}await rt.fulfill({status:204})});
  const p=await c.newPage();await p.goto(BASE+'/#ar',{waitUntil:'networkidle'});await p.waitForTimeout(800);
  await p.evaluate(id=>{location.hash='#p-'+id},P1);await p.waitForTimeout(500);await p.evaluate(id=>{addCart(id)},P1);await p.evaluate(()=>document.querySelector('#cartbtn').click());await p.waitForTimeout(400);
  await p.evaluate(()=>{const g=document.querySelector('#go');g&&g.click()});await p.waitForTimeout(400);await p.evaluate(()=>{flushTrack()});await p.waitForTimeout(500);await c.close();return evs};
 const ev=await seen(false),has=(t,k)=>ev.some(e=>e[0]===t&&(k==null||e[1]===k));
 A('storefront: visit, source, device, language',has('v','all')&&has('src')&&has('dev','mobile')&&has('lang','ar'),JSON.stringify(ev));
 A('storefront: product page view, add to cart, cart opened, checkout started',has('pv',P1)&&has('add',P1)&&has('cart','open')&&has('co','start'),JSON.stringify(ev));
 const evo=await seen(true);A('the owner\'s own device sends nothing',evo.length===0,JSON.stringify(evo));
 await b.close();
 // 6) the dashboard page itself
 const b2=await chromium.launch();const c2=await b2.newContext({viewport:{width:1200,height:900}});const p2=await c2.newPage();const errs=[];p2.on('pageerror',e=>errs.push(e.message));
 await p2.goto(BASE+'/manage-'+AT+'#admin-insights',{waitUntil:'networkidle'});
 if(await p2.$('#lgp')){await p2.fill('#lgp',PW);await p2.click('#lg button');await p2.waitForTimeout(1500)}
 await p2.waitForSelector('#insbox table, #insbox .empty2',{timeout:8000});await p2.waitForTimeout(800);
 const txt=await p2.innerText('#adbody');
 A('dashboard Insights tab shows KPIs, funnel, perfumes table',/Visits/.test(txt)&&/Funnel/.test(txt)&&/Perfumes — what gets attention/.test(txt)&&/Offers used in orders/.test(txt),txt.slice(0,300));
 await p2.click('[data-ind="30"]');await p2.waitForTimeout(1200);A('range buttons reload the numbers',(await p2.innerText('#insbox')).includes('Visits'));
 await p2.screenshot({path:'shots/insights.png',fullPage:true});
 A('dashboard: no JS errors',errs.length===0,errs.join('|'));
 const own=await p2.evaluate(()=>localStorage.getItem('scentro_owner'));A('opening the dashboard marks this device as the owner',own==='1');
 console.log(fail?fail+' FAILED':'all passed');await b2.close();process.exit(fail?1:0)})();
