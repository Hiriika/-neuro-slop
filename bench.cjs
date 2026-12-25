const {chromium}=require('playwright'),path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:720}});
 await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'APEX 67.html')).href);
 await p.evaluate(async()=>{await ready;cfg.level=0;await launch();state='test'});
 for(const level of [0,1,2,3,4,5])console.log(level,await p.evaluate(level=>{
 if(level){cfg.level=level;session=new Race();render.build(session)}
 const a=[];const gpu=render.gpu,g=gpu.getContext(),pixel=new Uint8Array(4),data=new Uint8Array(1280*720*4);
 for(const d of [0,87,846,1895]){
 session.player.s=d;render.race(session,0);hud(session);g.readPixels(0,0,1280,720,g.RGBA,g.UNSIGNED_BYTE,data);let hash=0;for(let i=0;i<data.length;i++)hash=(hash*31+data[i])>>>0;
 const t=performance.now();for(let j=0;j<6;j++){render.race(session,0);hud(session);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel)}
 const info=[d,hash,gpu.info.render.calls,gpu.info.render.triangles,Math.round((performance.now()-t)/6)];
 const vis=render.visibility;
 if(vis){
   for(const {m,g,inst,blocks,attributes,buffers} of vis.jobs){
    attributes.forEach((v,i)=>{v.array.set(buffers[i]);v.needsUpdate=true});blocks.forEach(b=>b.active=true);
    if(inst)m.count=buffers[0].length/16;else g.setDrawRange(0,Infinity);
   }
   render.visibility={prepare(){}};
   render.race(session,0);hud(session);const other=data.slice();g.readPixels(0,0,1280,720,g.RGBA,g.UNSIGNED_BYTE,other);
   let count=0,max=0;for(let i=0;i<data.length;i++)if(other[i]!==data[i]){count++;max=Math.max(max,Math.abs(data[i]-other[i]))}
   info.push(gpu.info.render.triangles,count,max);render.visibility=vis;
 }a.push(info)
 }return a},level));
 }finally{await b.close()}
})();
