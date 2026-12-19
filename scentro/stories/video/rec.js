const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file:///tmp/claude-0/vid/v.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1500);
const fps=24,dur=10;for(let i=0;i<fps*dur;i++){await p.evaluate(t=>setT(t),i/fps);await p.screenshot({path:`f_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92})}
await b.close()})()
