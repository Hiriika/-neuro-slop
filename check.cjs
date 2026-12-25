// Developer-only smoke tests for the standalone file, using an isolated offline Edge profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const fs=require('node:fs');
const solo=fs.mkdtempSync(path.join(process.env.TEMP,'apex67-offline-'));
const game=path.join(solo,'APEX 67.html');
fs.copyFileSync(path.resolve(__dirname,'APEX 67.html'),game);
const url=require('node:url').pathToFileURL(game).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},offline:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e);console.log(String(e.stack).slice(0,2000))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,2600))}});
  const shot=async label=>{await p.screenshot({path:path.join(process.env.TEMP,'apex67-'+label+'.jpg'),quality:92,timeout:30000});console.log('OK',label)};
  await p.goto(url);await p.evaluate(async()=>{await ready;await document.fonts.ready});
  await shot('menu');
  await p.click('#prefs');await shot('settings');await p.click('#ok');
  await p.click('[data-tab=garage]');await p.waitForFunction(()=>state==='garage'||!!$('errorText'));
  await p.evaluate(()=>{render.last=performance.now()+60000});
  await shot('garage');
  if(!process.argv.includes('--short')){
   for(let i=1;i<=3;i++){
    await p.keyboard.press('ArrowRight');await p.waitForTimeout(120);await shot('car'+i);
   }
   await p.keyboard.press('ArrowRight');
  }
  await p.click('#choose');
  await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.waitForTimeout(380);await shot('menu2');
  await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');
  await p.click('#play');await p.waitForFunction(()=>state==='racing'||!!$('errorText'));
  if(!process.argv.includes('--short')){
   await p.keyboard.down('w');await p.keyboard.down('Shift');
   await p.waitForFunction(()=>session.player.v>33);
   console.log('Launch',await p.evaluate(()=>[session.player.v,session.player.nitro,session.t,render.gpu.info.render]));
   assert(await p.evaluate(()=>session.player.nitro<100&&session.player.burn));
   await shot('nitro');
   await p.keyboard.up('Shift');await p.keyboard.down('a');await p.keyboard.down('Space');
   await p.waitForFunction(()=>session.drift>13);
   assert(await p.evaluate(()=>session.player.yaw<0));await shot('drift');
   await p.keyboard.up('Space');await p.keyboard.up('a');await p.keyboard.up('w');
   await p.keyboard.press('Escape');await p.waitForFunction(()=>state==='paused');
   await p.click('#config');await p.click('#ray button:first-child');await p.click('#quality button:first-child');await p.click('#ok');await p.click('#resume');
   assert(await p.evaluate(()=>!cfg.ray&&!render.gpu.shadowMap.enabled));
   await p.keyboard.press('r');
   for(let i=1;i<=5;i++){
    await p.keyboard.press('c');await p.waitForTimeout(150);await shot('cam'+i);
    assert.equal(await p.evaluate(()=>cfg.cam),i%5);
   }
   await p.keyboard.down('q');await p.waitForTimeout(150);await shot('rear');await p.keyboard.up('q');
   await p.keyboard.press('Escape');await p.click('#config');await p.click('#ray button:last-child');await p.click('#quality button:last-child');await p.click('#ok');
   await p.click('#again');await p.waitForFunction(()=>state==='racing');
   assert(await p.evaluate(()=>cfg.ray&&render.gpu.shadowMap.enabled));
  }
  await p.evaluate(()=>{state='test';session.t=1;hud(session);render.race(session,.01)});
  await shot('start');
  const demo=(i,s,cam=0)=>p.evaluate(([i,s,cam])=>{
   if(i!==cfg.level){cfg.level=i;session=new Race();render.build(session)}
   cfg.cam=cam;session.t=12;
   session.cars.forEach((c,j)=>{c.s=s+j*13;c.v=54});
   render.race(session,.02);hud(session);return render.gpu.info.render;
  },[i,s,cam]);
  console.log(await demo(0,39,1));await shot('cockpit');
  await demo(0,85);await shot('coast');
  if(!process.argv.includes('--short')){
   for(let i=1;i<6;i++){await demo(i,106,0);await shot('track'+i)}
  }
  console.log(await p.evaluate(()=>{
   cfg.cam=0;state='racing';session.t=25;session.player.s=session.track.len*2-.005;session.player.v=20;
   session.step(1/120);if(session.done)finish(session);
   return {state,rank:session.rank,saved:localStorage.apex67};
  }));
  await shot('finish');
  await p.click('#quit');await p.click('[data-tab=scores]');await shot('scores');
  await p.reload();await p.waitForFunction(()=>!!cfg.best[cfg.level+'-'+cfg.diff]);
  if(errors.length)throw Error('Errors: '+errors.length);
 }finally{await browser.close()}
})();
