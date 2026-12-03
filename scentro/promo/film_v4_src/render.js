const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.addInitScript(TTJ=>{window.TT=TTJ},JSON.parse(fs.readFileSync('tt.json')));await p.goto('file:///tmp/claude-0/film3/film.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(2500);
 const only=process.argv[2]?process.argv[2].split(',').map(Number):null;const FPS=30,DUR=14.7;fs.mkdirSync('frames',{recursive:true});
 const ts=only||Array.from({length:Math.round(DUR*FPS)},(_,i)=>i/FPS);
 for(let i=0;i<ts.length;i++){const t=ts[i];await p.evaluate(t=>render(t),t);await p.screenshot({path:only?`test_${t}.jpg`:`frames/f${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}
 await b.close()})()
