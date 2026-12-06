// Packages: ready-made sets of 3, priced by the normal promotions, managed from the dashboard.
const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:8788',AT=process.env.AT||'testtoken123456',PW=process.env.PW||'test-password-123';
(async()=>{let fail=0;const A=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
 const lg=await fetch(BASE+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json','x-admin':AT},body:JSON.stringify({password:PW})});const ck=lg.headers.get('set-cookie').split(';')[0];
 const adm=(p,m,b)=>fetch(BASE+'/api/admin/'+p,{method:m||'GET',headers:{'content-type':'application/json',cookie:ck,'x-admin':AT},body:b&&JSON.stringify(b)}).then(r=>r.json());
 const pr=(await adm('products')).products;const sel=Object.values(pr).filter(p=>p.collection==='selective'&&p.stock>0).slice(0,12);
 for(const p of sel)await adm('products/'+p.id,'PUT',{price:p.price,was:p.was,stock:30,hidden:false});
 const ids=sel.map(p=>p.id);
 // 1) the store publishes only complete sets
 let st=await (await fetch(BASE+'/api/store')).json();A('store payload has a packages list',Array.isArray(st.packages));
 const base=st.packages.length;
 // 2) dashboard API: save / validate
 const mk=(id,items,extra)=>({id,name:'Set '+id,nameAr:'باقة '+id,blurb:'b',blurbAr:'ب',tag:'him',items,active:true,...extra});
 let r=await adm('packages','PUT',{packages:[mk('aa1',[ids[0],ids[1],ids[2]]),mk('bb2',[ids[3],ids[4],ids[5]],{tag:'mixed'}),mk('cc3',[ids[6],ids[7],ids[8]],{active:false})]});A('saves a valid list',r.ok);
 st=await (await fetch(BASE+'/api/store')).json();A('active sets are public, hidden ones are not',st.packages.length===2&&st.packages.every(p=>p.items.length===3)&&!st.packages.some(p=>p.id==='cc3'));
 A('rejects two items',!(await adm('packages','PUT',{packages:[mk('x1',[ids[0],ids[1]])]})).ok);
 A('rejects duplicate perfumes inside a set',!(await adm('packages','PUT',{packages:[mk('x2',[ids[0],ids[0],ids[1]])]})).ok);
 A('rejects an unknown perfume',!(await adm('packages','PUT',{packages:[mk('x3',[ids[0],ids[1],'nope'])]})).ok);
 A('rejects duplicate set ids',!(await adm('packages','PUT',{packages:[mk('d1',[ids[0],ids[1],ids[2]]),mk('d1',[ids[3],ids[4],ids[5]])]})).ok);
 A('rejects a bad id',!(await adm('packages','PUT',{packages:[mk('Bad Id!',[ids[0],ids[1],ids[2]])]})).ok);
 A('nothing public changed by the rejected saves',(await (await fetch(BASE+'/api/store')).json()).packages.length===2);
 const anon=await fetch(BASE+'/api/admin/packages',{headers:{'x-admin':AT}});A('the dashboard list is private',anon.status===401);
 // 3) a set hides itself while one perfume is sold out
 const p0=pr[ids[0]];await adm('products/'+ids[0],'PUT',{price:p0.price,was:p0.was,stock:0,hidden:false});
 st=await (await fetch(BASE+'/api/store')).json();A('sold-out perfume hides its set',!st.packages.some(p=>p.id==='aa1')&&st.packages.some(p=>p.id==='bb2'));
 await adm('products/'+ids[0],'PUT',{price:p0.price,was:p0.was,stock:30,hidden:false});
 // 4) the storefront
 const b=await chromium.launch();
 for(const [label,vp,mob,hash] of [['desktop EN',{width:1280,height:900},false,'#en'],['mobile AR',{width:390,height:844},true,'#ar']]){
  const c=await b.newContext({viewport:vp,isMobile:mob,hasTouch:mob});await c.addInitScript(()=>{const d=new Date();localStorage.setItem('scentro_welcome',JSON.stringify(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')))});
  const evs=[];await c.route('**/api/track',async rt=>{try{evs.push(...JSON.parse(rt.request().postData()))}catch{}await rt.fulfill({status:204})});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(BASE+'/'+hash,{waitUntil:'networkidle'});await p.waitForTimeout(700);
  A(label+': Packages section and category card are visible',await p.evaluate(()=>!document.querySelector('#packages').hidden&&!document.querySelector('#catPkg').hidden&&document.querySelectorAll('.pset').length===2));
  const first=await p.evaluate(()=>{const e=document.querySelector('.pset');return {t:e.innerText,li:e.querySelectorAll('li').length}});
  A(label+': a set shows 3 perfumes, "inspired by" lines, 50 and the saving',first.li===3&&/50/.test(first.t.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))&&(/Inspired by|مستوحى من/.test(first.t)),first.t.slice(0,300));
  A(label+': category card sits in the collection grid',await p.evaluate(()=>{const c=document.querySelector('.cats');return c.classList.contains('five')||c.classList.contains('six')}));
  await p.screenshot({path:`shots/packages_${label.replace(' ','_')}.png`,clip:undefined,fullPage:false});
  await p.evaluate(()=>document.querySelector('#packages').scrollIntoView());await p.waitForTimeout(500);await p.screenshot({path:`shots/packages_sec_${label.replace(' ','_')}.png`});
  // the set has its own page with all three perfumes
  const hh=await p.evaluate(()=>document.querySelector('.pset').dataset.pkgo);
  await p.evaluate(()=>document.querySelector('.pset h3').click());await p.waitForTimeout(700);
  const pg=await p.evaluate(()=>({h:location.hash,n:document.querySelectorAll('.pi3').length,imgs:[...document.querySelectorAll('.pi3 img')].every(i=>i.complete&&i.naturalWidth>0),insp:document.querySelectorAll('.pi3 .ins b').length,acc:document.querySelectorAll('.pi3 .acc em').length,title:document.title,add:!!document.querySelector('#pkpadd'),stick:!!document.querySelector('#stick [data-pkadd]')}));
  A(label+': clicking a set opens its page with 3 pictures, inspired-by lines and notes',pg.h===hh&&pg.n===3&&pg.imgs&&pg.insp===3&&pg.acc>=3&&pg.add&&pg.stick,JSON.stringify(pg));
  await p.screenshot({path:`shots/pkgpage_${label.replace(' ','_')}.png`,fullPage:true});
  await p.evaluate(()=>document.querySelector('#pback').click());await p.waitForTimeout(500);
  await p.evaluate(()=>{cart={};saveCart();updateCount()});
  await p.evaluate(()=>document.querySelector('.pset [data-pkadd]').click());await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('#dclose').click());await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('.pset [data-pkadd]').click());await p.waitForTimeout(400);
  const twice=await p.evaluate(()=>({q:Object.values(cart),btn:document.querySelector('.pset [data-pkadd]').textContent}));
  A(label+': pressing "add set" twice does NOT double the perfumes and the button says it is in the cart',twice.q.length===3&&twice.q.every(x=>x===1)&&/✓/.test(twice.btn),JSON.stringify(twice));
  await p.evaluate(()=>document.querySelector('#dclose').click());await p.waitForTimeout(300);
  await p.evaluate(()=>{cart={};saveCart();updateCount();renderPackages()});
  A(label+': Packages sits above the notes finder, with a button in the hero',await p.evaluate(()=>!!(document.querySelector('#packages').compareDocumentPosition(document.querySelector('#finder'))&Node.DOCUMENT_POSITION_FOLLOWING)&&!document.querySelector('#heroPkg').hidden));
  if(mob){await p.click('#menubtn');await p.waitForTimeout(500);const mm=await p.evaluate(()=>[...document.querySelectorAll('#mnav nav > a')].filter(a=>!a.hidden).map(a=>a.getAttribute('href')));A(label+': the phone menu lists Packages right after the notes finder',mm[1]==='#packages',mm.join());await p.click('#mclose');await p.waitForTimeout(300)}
 await p.click('[data-pkadd]');await p.waitForTimeout(800);
  const cart=await p.evaluate(()=>({n:Object.keys(cart).length,q:Object.values(cart).reduce((a,b)=>a+b,0),foot:document.querySelector('#dfoot').innerText.replace(/\n/g,' | ')}));
  A(label+': "add set" puts 3 perfumes in the cart at 50 + delivery',cart.n===3&&cart.q===3&&/(50|٥٠)/.test(cart.foot.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))),cart.foot);
  await p.evaluate(()=>flushTrack());await p.waitForTimeout(300);A(label+': the set is counted for the dashboard',evs.some(e=>e[0]==='pkg'),JSON.stringify(evs));
  A(label+': no JS errors',errs.length===0,errs.join('|'));await c.close()}
 await b.close();
 // 5) the dashboard tab
 const b2=await chromium.launch();const c2=await b2.newContext({viewport:{width:1200,height:900}});const p2=await c2.newPage();const errs=[];p2.on('pageerror',e=>errs.push(e.message));
 await p2.goto(BASE+'/manage-'+AT+'#admin-packages',{waitUntil:'networkidle'});if(await p2.$('#lgp')){await p2.fill('#lgp',PW);await p2.click('#lg button');await p2.waitForTimeout(1500)}
 await p2.waitForSelector('#pkbox .card2',{timeout:8000});const txt=await p2.innerText('#pkbox');
 A('dashboard lists the sets with perfumes and states',/Set aa1/.test(txt)&&/hidden/.test(txt),txt.slice(0,300));
 await p2.click('#pknew');await p2.fill('input[name=name]','UI Test Set');const opts=await p2.$$eval('select[name=i0] option',o=>o.map(x=>x.value).filter(Boolean));
 await p2.selectOption('select[name=i0]',opts[0]);await p2.selectOption('select[name=i1]',opts[1]);await p2.selectOption('select[name=i2]',opts[2]);await p2.click('#pksave');await p2.waitForTimeout(1200);
 A('a new set can be created in the dashboard',/UI Test Set/.test(await p2.innerText('#pkbox'))&&(await adm('packages')).packages.some(x=>x.name==='UI Test Set'));
 p2.once('dialog',d=>d.accept());await p2.locator('.card2',{hasText:'UI Test Set'}).locator('[data-pkdel]').click();await p2.waitForTimeout(1000);
 A('...and deleted',!(await adm('packages')).packages.some(x=>x.name==='UI Test Set'));
 await p2.screenshot({path:'shots/packages_admin.png',fullPage:true});A('dashboard: no JS errors',errs.length===0,errs.join('|'));
 await adm('packages','PUT',{packages:[]});
 console.log(fail?fail+' FAILED':'all passed');await b2.close();process.exit(fail?1:0)})();
