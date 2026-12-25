const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.log(String(e.stack).slice(0,440))});
 const shot=async n=>{await p.waitForTimeout(330);await p.screenshot({path:path.join(process.env.TEMP,'apex67-'+n+'.jpg'),quality:93});console.log('OK',n)};
 await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'APEX 67.html')).href);
 await p.waitForFunction(()=>render?.hero);await p.waitForTimeout(1150);await shot('show');
 await p.click('#autoView');await p.click('#angles button:last-child');await p.waitForTimeout(800);
 await p.mouse.move(900,381);await p.mouse.down();await p.mouse.move(1010,318);await p.mouse.up();
 await p.keyboard.press('F3');assert(await p.isHidden('#meter'));await p.keyboard.press('F3');
 await p.click('[data-tab=garage]');await p.waitForFunction(()=>state==='garage');
 for(const i of [4,5]){
  await p.click('#cars button:nth-child('+(i+1)+')');await shot('gar'+i);
  await p.evaluate(()=>{if(!admin)$('admin').click();$('upgrade').click();for(const k of Object.keys(parts)){category(!Array.isArray(parts[k][1]));showPart(k);offer(k==='paint'?8:parts[k][2].length-1);$('buy').click()}toggleShop(false);render.angle=2.28;render.last=performance.now()+60000});
  assert(await p.evaluate(()=>installed().engine===3&&installed().wing===4));await shot('rear'+i);
  await p.click('#choose');await p.waitForFunction(()=>render?.hero);await shot('front'+i);
  await p.click('#play');await p.waitForFunction(()=>state==='racing');
  await p.evaluate(()=>{state='test';session.player.s=15;session.t=4;render.race(session,.01);hud(session)});await shot('go'+i);
  await p.evaluate(()=>menu('garage'));await p.waitForFunction(()=>state==='garage');
 }
 assert(!errors.length);
 }finally{await b.close()}
})();
