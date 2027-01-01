// Cart lines: one-tap free-delivery code + "complete your set". Runs against the LIVE site without placing an order: node test_cart_lines.js live
const {chromium}=require('playwright'),fs=require('fs');const LIVE=process.argv[2]==='live';const html=LIVE?'':fs.readFileSync(process.argv[3],'utf8');let fail=0;const A=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY}});
await Promise.all([['ar',390,844],['en',360,640]].map(async([lg,w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:2});
await c.addInitScript(()=>{localStorage.setItem('scentro_owner','1');const d=new Date();localStorage.setItem('scentro_welcome',JSON.stringify(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')))});
const p=await c.newPage();p.on('pageerror',e=>A(lg+' pageerror',false,e.message));await p.route('**/api/stat*',r=>r.abort());
if(!LIVE)await p.route(u=>u.href==='https://scentrojo.com/'||u.href.startsWith('https://scentrojo.com/#'),r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
if(!LIVE&&process.argv[4])await p.route('**/api/store*',r=>r.fulfill({body:fs.readFileSync(process.argv[4],'utf8'),contentType:'application/json'}));
await p.goto('https://scentrojo.com/#'+lg,{waitUntil:'load'});await p.waitForTimeout(1200);
const cart=(ids,z='amman')=>p.evaluate(([ids,z])=>{cart={};ids.forEach(i=>cart[i]=1);setZone(z);code='';COUPON=null;couponMsg='';step='cart';renderDrawer();openDrawer()},[ids,z]).then(()=>p.waitForTimeout(450));
const tot=()=>p.evaluate(()=>{const q=quote();return [q.total,q.delivery]}).then(String),has=s=>p.locator(s).count();
const txt=await p.evaluate(()=>{const o=[];PACKAGES.forEach(k=>k.items.forEach(m=>{cart={};k.items.filter(i=>i!==m).forEach(i=>cart[i]=1);const s=setNudge();const d=document.createElement('div');d.innerHTML=setNudgeHtml();o.push([k.id,m,s&&s.extra,s&&s.p.id===m,d.innerText.replace(/\s+/g,' ')])}));return o});
if(!LIVE)txt.forEach(x=>console.log(lg,x.join(' | ')));
A(lg+' all selective pairs offer a third at 10',txt.filter(x=>x[0]!=='niche-trio').every(x=>x[2]===10));A(lg+' niche set shows nothing',txt.filter(x=>x[0]==='niche-trio').every(x=>x[2]===null));
await cart(['34','45']);A(lg+' 53 before',await tot()==='53,3',await tot());A(lg+' both lines',await has('.setn')===1&&await has('#codeadd')===1);await p.screenshot({path:`/tmp/c1_${lg}.png`});
await p.click('[data-setadd]');await p.waitForTimeout(300);A(lg+' set 60+3',await tot()==='63,3',await tot());A(lg+' set line gone',await has('.setn')===0);
await p.click('#codeadd');await p.waitForSelector('.cmsg.ok',{timeout:8000});A(lg+' one tap: 60 free delivery',await tot()==='60,0',await tot());A(lg+' code line gone',await has('#codeadd')===0);await p.waitForTimeout(3500);await p.screenshot({path:`/tmp/c2_${lg}.png`});
await cart(['34','45'],'out');const o=await tot();await p.click('#codeadd');await p.waitForSelector('.cmsg.ok');A(lg+' outside Amman free',await tot()==='50,0',o+' '+await tot());
await cart(['34']);A(lg+' one perfume: code line only',await has('.setn')===0&&await has('#codeadd')===1);await cart(['82']);A(lg+' mist only: neither',await has('.setn')===0&&await has('#codeadd')===0);
await cart(['34','45','40']);A(lg+' full set: no line',await has('.setn')===0);await cart(['19','5']);A(lg+' two niche: no line',await has('.setn')===0);await cart(['34','19']);A(lg+' one selective + one niche: no line',await has('.setn')===0);
const due=async(c,want)=>{await p.evaluate(c=>{cart=c;code='';COUPON=null;couponMsg='';setZone('amman');step='cart';renderDrawer()},c);const g=await p.evaluate(()=>{const q=quote();return q.subtotal-q.discount});A(lg+' '+JSON.stringify(c)+' = '+want,Math.abs(g-want)<.01,g)};
await due({78:1},25);await due({78:1,71:1},50);await due({78:1,71:1,34:1},60);await due({78:3},60);await due({34:1,45:1,40:1,78:1},85);await due({34:1,45:1,40:1,78:1,71:1},110);await due({34:1,45:1,40:1,78:1,71:1,77:1},120);await due({27:6},120);await due({19:1,5:1,15:1},95);await due({9:1,12:1,26:1},135);await due({78:1,71:1,19:1},95);await due({78:1,71:1,34:1,19:1,5:1,15:1},155);await due({78:1,71:1,34:1,82:1},65);
await cart(['78','71']);A(lg+' any two selective: choose line',await has('.setn')===1&&await has('.setn .btn[data-setpick]')===1,await p.locator('.setn').innerText().catch(()=>''));await p.screenshot({path:`/tmp/c3_${lg}.png`});
await p.click('.setn [data-setpick]');await p.waitForTimeout(1500);A(lg+' choose opens Selective only',await p.evaluate(()=>colV==='selective'&&!document.querySelector('#drawer').classList.contains('on')&&Math.abs(document.querySelector('#shop').getBoundingClientRect().top)<250),await p.evaluate(()=>location.hash+' '+document.querySelector('#shop').getBoundingClientRect().top));await p.screenshot({path:`/tmp/c4_${lg}.png`});
await cart(['34','45']);A(lg+' set pair also lets them choose another',await has('.setn .lk')===1);
A(lg+' no sideways scroll',await p.evaluate(()=>document.querySelector('#dbody').scrollWidth<=document.querySelector('#dbody').clientWidth+1))}));
await b.close();console.log('fails',fail)})()
