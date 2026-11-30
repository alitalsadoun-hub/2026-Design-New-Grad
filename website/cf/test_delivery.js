// Delivery fee rule: Amman 3 always; outside Amman 5, or 3 when the order has 2+ perfumes (body mist / room spray do not count).
const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:8788',AT=process.env.AT||'testtoken123456',PW=process.env.PW||'test-password-123';
const post=(p,b)=>fetch(BASE+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(async r=>({s:r.status,d:await r.json()}));
const seen=()=>{const d=new Date();localStorage.setItem('scentro_welcome',JSON.stringify(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')))};
(async()=>{let fail=0;const A=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
 const lg=await fetch(BASE+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json','x-admin':AT},body:JSON.stringify({password:PW})});const ck=lg.headers.get('set-cookie').split(';')[0];
 const adm=(p,m,b)=>fetch(BASE+'/api/admin/'+p,{method:m||'GET',headers:{'content-type':'application/json',cookie:ck,'x-admin':AT},body:b&&JSON.stringify(b)}).then(r=>r.json());
 // plenty of stock for every test order
 const pr=(await adm('products')).products;const niche=Object.values(pr).filter(p=>p.collection==='niche'),sel=Object.values(pr).filter(p=>p.collection==='selective'),mist=Object.values(pr).find(p=>p.collection==='mist');
 for(const p of [niche[0],niche[1],sel[0],mist])await adm('products/'+p.id,'PUT',{price:p.price,was:p.was,stock:80,hidden:false});
 const n1=niche[0].id,n2=niche[1].id,s1=sel[0].id,m1=mist.id;let k=0;
 const order=async(cart,gov)=>(await post('/api/order',{cart,customer:{name:'Delivery Test',phone:'07987'+String(10000+(k++)).slice(1)+'0',gov,address:'Test street 12'}})).d;
 const fee=async(cart,gov)=>{const d=await order(cart,gov);return d.ok?d.delivery:'ERR '+d.error};
 A('Amman, 1 perfume -> 3',await fee({[n1]:1},'Amman')===3);
 A('Amman, 3 perfumes -> 3',await fee({[n1]:1,[n2]:1,[s1]:1},'Amman')===3);
 A('Zarqa, 1 perfume -> 5',await fee({[n1]:1},'Zarqa')===5);
 A('Irbid, 2 different perfumes -> 3',await fee({[n1]:1,[s1]:1},'Irbid')===3);
 A('Aqaba, the same perfume twice -> 3',await fee({[n1]:2},'Aqaba')===3);
 A('Balqa (Salt), 1 perfume -> 5',await fee({[n2]:1},'Balqa (Salt)')===5);
 A('outside Amman, 1 perfume + 3 body mists -> still 5 (mists do not count)',await fee({[n1]:1,[m1]:3},'Karak')===5);
 A('outside Amman, body mists only -> 5',await fee({[m1]:2},'Jerash')===5);
 A('Amman, body mist only -> 3',await fee({[m1]:2},'Amman')===3);
 // the shop can change the prices from the dashboard
 await adm('settings','PUT',{deliveryFee:2,deliveryOut:6,deliveryMulti:4,deliveryMultiMin:3});
 A('after changing prices in the dashboard: Amman 2',await fee({[n1]:1},'Amman')===2);
 A('...outside 6 with 2 perfumes (needs 3 now)',await fee({[n1]:1,[s1]:1},'Zarqa')===6);
 A('...outside 4 with 3 perfumes',await fee({[n1]:1,[s1]:1,[n2]:1},'Zarqa')===4);
 const st=await (await fetch(BASE+'/api/store')).json();A('the store publishes the four numbers',st.delivery&&st.delivery.amman===2&&st.delivery.out===6&&st.delivery.multi===4&&st.delivery.multiMin===3,JSON.stringify(st.delivery));
 A('fee below 1 is refused',(await adm('settings','PUT',{deliveryOut:0})).ok===false);
 await adm('settings','PUT',{deliveryFee:3,deliveryOut:5,deliveryMulti:3,deliveryMultiMin:2});
 // ---- browser
 const b=await chromium.launch();
 for(const [label,hash] of [['mobile EN','#en'],['mobile AR','#ar']]){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});await c.addInitScript(seen);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(BASE+'/'+hash,{waitUntil:'networkidle'});await p.waitForTimeout(500);
  const del=async()=>await p.evaluate(()=>{const r=[...document.querySelectorAll('#dfoot .tot')].find(x=>/Delivery|التوصيل/.test(x.innerText)&&!x.classList.contains('big'));return r?r.innerText.replace(/\s+/g,' '):''});
  await p.evaluate(([a])=>{addCart(a)},[n1]);await p.evaluate(()=>document.querySelector('#cartbtn').click());await p.waitForTimeout(400);
  A(label+': cart has the "deliver to" chooser, Amman selected by default',await p.evaluate(()=>!!document.querySelector('[data-zone=amman].on')&&!!document.querySelector('[data-zone=out]')));
  A(label+': Amman -> delivery 3',/(3|٣)/.test(await del()),await del());
  await p.click('[data-zone=out]');await p.waitForTimeout(300);
  A(label+': outside Amman + 1 perfume -> delivery 5',/(5|٥)/.test(await del()),await del());
  A(label+': a nudge says one more perfume brings it down to 3',await p.evaluate(()=>/(3|٣)/.test([...document.querySelectorAll('.nudge')].map(n=>n.innerText).join(' '))&&/perfume|عطر/i.test([...document.querySelectorAll('.nudge')].map(n=>n.innerText).join(' '))));
  await p.screenshot({path:`shots/delivery_${label.replace(' ','_')}.png`});
  await p.evaluate(a=>{addCart(a)},s1);await p.waitForTimeout(400);
  A(label+': outside Amman + 2 perfumes -> delivery 3 and the nudge is gone',/(3|٣)/.test(await del())&&!(await p.evaluate(()=>/(perfume|عطر)/i.test([...document.querySelectorAll('.nudge')].map(n=>n.innerText).join(' ')&&1?[...document.querySelectorAll('.nudge')].filter(n=>/drops|ينزل/.test(n.innerText)).map(n=>n.innerText).join(' '):''))),await del());
  await p.evaluate(a=>{cart={};cart[a]=1;saveCart();updateCount();renderDrawer()},n1);await p.waitForTimeout(300);
  await p.click('#go');await p.waitForTimeout(300);
  A(label+': outside Amman: governorate list has no Amman and nothing is preselected',await p.evaluate(()=>{const s=document.querySelector('select[name=g]');const v=[...s.options].map(o=>o.value);return s.value===''&&!v.includes('Amman')&&v.length===12&&!!document.querySelector('input[name=z]')}));
  await p.fill('input[name=n]','Zone Tester');await p.fill('input[name=p]','0798'+(label.includes('AR')?'555':'444')+'333');await p.fill('input[name=z]','Hashmi');await p.click('#pl');await p.waitForTimeout(300);
  A(label+': placing without a governorate is blocked (street is optional, left empty)',await p.evaluate(()=>document.querySelector('#f4').classList.contains('err')));
  await p.selectOption('select[name=g]','Zarqa');await p.waitForTimeout(200);A(label+': Zarqa keeps delivery at 5',/(5|٥)/.test(await del()),await del());await p.click('#pl');await p.waitForTimeout(1200);
  const done=await p.innerText('#dbody');A(label+': order placed',/SC-\d{5}/.test(done));
  const wa=decodeURIComponent((await p.getAttribute('.btn.wa2','href')).split('text=')[1]);A(label+': message says delivery 5 and the delivery block total includes it',/التوصيل: 5 دينار/.test(wa)&&/المنطقة: الزرقاء — Hashmi\n/.test(wa),wa);
  {const p2=await c.newPage();await p2.goto(BASE+'/'+hash,{waitUntil:'networkidle'});await p2.waitForTimeout(400);
   await p2.evaluate(([a])=>{setZone('amman');cart={};addCart(a)},[n1]);await p2.evaluate(()=>document.querySelector('#cartbtn').click());await p2.waitForTimeout(300);await p2.click('#go');await p2.waitForTimeout(300);
   A(label+': Amman: no governorate list, an area-name box instead',await p2.evaluate(()=>!document.querySelector('select[name=g]')&&!!document.querySelector('input[name=z]')));
   await p2.fill('input[name=n]','Amman Tester');await p2.fill('input[name=p]','0797'+(label.includes('AR')?'666':'777')+'222');await p2.fill('textarea[name=a]','Building 7, second floor');await p2.click('#pl');await p2.waitForTimeout(300);
   A(label+': Amman: area name is required',await p2.evaluate(()=>document.querySelector('#f5').classList.contains('err')));
   await p2.fill('input[name=z]','Abdoun');await p2.click('#pl');await p2.waitForTimeout(1200);
   const wa2=decodeURIComponent((await p2.getAttribute('.btn.wa2','href')).split('text=')[1]);A(label+': Amman order: message has delivery 3 and the area',/التوصيل: 3 دينار/.test(wa2)&&/المنطقة: عمّان — Abdoun/.test(wa2),wa2)}
  A(label+': no JS errors',errs.length===0,errs.join('|'));await c.close()}
 console.log(fail?fail+' FAILED':'all passed');await b.close();process.exit(fail?1:0)})();
