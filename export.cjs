// Extract the game meshes with their hierarchy and baked instrument textures.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.argv[2]);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true});
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'APEX 67.html')).href);
  const extra=process.argv.includes('--utility');
  for(const i of extra?[4,5]:[0,1,2,3]){
   const data=await p.evaluate(async i=>{
    await ready;await document.fonts.ready;
    const scene=new T.Scene(),env=new Environment(scene,0,true),kit=freshBuild();
    const model=makeCar(scene,i,models[i].paint,true,env,kit);
    model.root.remove(model.shadow,model.shield);
    for(const f of model.flames)model.body.remove(f);
    const mats=[],nodes=[],byMat=new Map();
    function material(m){
     if(byMat.has(m))return byMat.get(m);
     const n=mats.length;byMat.set(m,n);
     const label=m.name||'Finish '+n;
     const kind=m===model.cabin.dial||m.map===model.cabin.dial?'Telemetry':m.map===model.cabin.gps?'Navigation':label;
     let tex=m.map?.image;
     if(tex&&m.color.getHex()!==0xffffff)tex=canvas2(tex.width,tex.height,(c,w,h)=>{
      c.drawImage(m.map.image,0,0);c.globalCompositeOperation='multiply';c.fillStyle='#'+m.color.getHexString();c.fillRect(0,0,w,h);
     });
     mats.push({name:kind,rgb:m.color.toArray(),opacity:m.opacity,flat:!!m.isMeshBasicMaterial,
      repeat:m.map?.repeat.toArray(),image:tex?.toDataURL('image/png').split(',')[1]});return n;
    }
    const encode=array=>{
     let raw='',a=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
     for(let j=0;j<a.length;j+=8192)raw+=String.fromCharCode(...a.subarray(j,j+8192));
     return btoa(raw);
    };
    function add(o,parent){
     const idx=nodes.length;o.updateMatrix();
     const rec={name:o.name||'',matrix:o.matrix.toArray(),parent};
     nodes.push(rec);
     if(o.isMesh){
      rec.mat=material(o.material);
      const g=o.geometry;
      for(const k of ['position','normal','uv'])rec[k]=encode(g.attributes[k].array);
      rec.tris=encode(g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:g.attributes.position.count},(_,j)=>j));
     }
     for(const child of o.children)add(child,idx);
    }
    add(model.root,-1);
    return {name:models[i].name,nodes,mats};
   },i);
   if(extra)fs.writeFileSync(path.join(out,data.name+'.glb'),require('./glb.cjs')(data));
   else fs.writeFileSync(path.join(out,'vehicle'+i+'.json'),JSON.stringify(data));
   console.log(i,data.nodes.length,data.mats.length);
  }
 }finally{await browser.close()}
})();
