// All measurements are in metres, relative to the chassis. The cockpit is
// shared by the driver camera, the garage and the editable Blender model.
function named(p,name){const g=group(p);g.name=name;return g}
const fabrics={};
function textile(type){
 if(fabrics[type])return fabrics[type].clone();
 const t=texture(canvas2(256,256,(c,w,h)=>{
  const rand=rnd(67);
  c.fillStyle='#b8b8ba';c.fillRect(0,0,w,h);
  if(type==='carbon'){
   for(let j=0;j<32;j++)for(let i=0;i<32;i++){
    const f=(i+j)%4<2;
    for(let k=0;k<8;k++){
     c.fillStyle='hsl(220,8%,'+((f?63:85)-k*3+rand()*5)+'%)';
     c.fillRect(i*8+(f?k:0),j*8+(f?0:k),f?1:8,f?8:1);
    }
   }
  }else for(let i=0;i<31000;i++){
   c.fillStyle=rand()<.52?'#ffffff4a':'#0a0a092d';c.fillRect(rand()*256,rand()*256,1,1.5);
  }
 }));
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);fabrics[type]=t;return t;
}
function cockpit(parent,design=0){
 const shell=named(parent,'Cockpit • 67 Clubsport');
 const leather=lit(0x474853,12,0x353544,{map:textile('leather')});
 const weave=lit(0x5c606d,48,0x505568,{map:textile('carbon')});
 const suede=lit(0x202129,7,0x24222a),black=lit(0x0b0c11,27,0x303038);
 const fascia=lit(0x151821,85,0x9494a7),silver=lit(0x979eab,76,0xd4e1f4);
 const amber=flat([0xff5920,0xff2640,0xffbe28,0x05dbff,0xff9834,0x55ffdc][design]),thread=lit(amber.color,15);
 const polar=flat(0xe4efff),aqua=flat(0x57f9fc);
 for(const [m,name] of [[leather,'Nappa • anthracite'],[weave,'Woven carbon'],[suede,'Alcantara'],[black,'Soft touch polymer'],[fascia,'Piano black'],[silver,'Brushed aluminium'],[amber,'Cabin backlight'],[thread,'Contrast stitching'],[polar,'Ceramic markings'],[aqua,'Status LED']])m.name=name;
 const disk=(g,m,x,y,z,r,h,n=32)=>{
  const o=mesh(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z);o.rotation.x=PI/2;return o;
 };
 const ring=(g,m,x,y,z,r,b=0.003,n=40)=>mesh(g,new T.TorusGeometry(r,b,9,n),m,x,y,z);
 function badge(g,str,x,y,z,w,h,ink='#edf6ff'){
  const m=labelMat(str,ink,null,384,100,.87,true);m.name=str;
  return mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);
 }
 function padded(g,m,x,y,z,w,h,l,b=.01){
  b=Math.min(w/2,h/2,l/2,b)*.94;
  const geo=new T.BoxGeometry(w,h,l,6,6,6),p=geo.attributes.position;
  const v=new V(),q=new V(),lo=new V(b-w/2,b-h/2,b-l/2),hi=lo.clone().negate();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);q.copy(v).clamp(lo,hi);v.sub(q).normalize().multiplyScalar(b).add(q);p.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();return mesh(g,geo,m,x,y,z);
 }
 const dash=named(shell,'Dashboard • stitched leather');
 const rows=[[-1.055,.709],[-.915,.739],[-.765,.747],[-.63,.744],[-.579,.719],[-.549,.695],[-.536,.657],[-.552,.595],[-.618,.478]];
 skin(dash,leather,rows.map(([z,y])=>Array.from({length:37},(_,i)=>{
  const x=(i-18)*.048;
  return [x,y+.071*Math.exp(-((x+.355)**2)/.049)-.042*x*x,z-.062*x*x];
 })));
 const rail=(m,y,z,r)=>tube(dash,m,[[-.855,y-.019,z-.087],[-.4,y,z],[0,y,z+.016],[.42,y,z],[.855,y-.019,z-.087]],r,8);
 rail(silver,.629,-.529,.009);rail(amber,.616,-.528,.0032);
 rail(black,.607,-.529,.006);
 for(let i=0;i<112;i++){
  const x=-.83+i*.0149;
  const y=.747+.071*Math.exp(-((x+.355)**2)/.049)-.042*x*x;
  box(dash,thread,x,y+.002,-.75,.009,.0018,.0018);
 }
 padded(dash,weave,.43,.541,-.63,.826,.138,.184,.023);
 padded(dash,suede,.43,.433,-.66,.768,.119,.162,.024);
 padded(dash,silver,.417,.499,-.532,.115,.013,.012);
 badge(dash,models[design].name.toUpperCase(),.487,.565,-.53,.174,.029);
 for(const x of [-.745,-.102,.112,.735]){
  const z=Math.abs(x)>.5?-.56:-.512;
  disk(dash,black,x,.7,z,.066,.059);ring(dash,silver,x,.7,z+.032,.058,.005);
  ring(dash,amber,x,.7,z+.033,.053,.0016);
  for(let i=-3;i<=3;i++)box(dash,suede,x,.7+i*.012,z+.034,Math.sqrt(.05**2-(i*.012)**2)*2,.006,.014).rotation.x=.32;
  padded(dash,silver,x,.7,z+.047,.037,.009,.011);
 }
 const binnacle=named(shell,'Cluster • binnacle');
 padded(binnacle,black,-.366,.712,-.542,.42,.212,.126,.041);
 padded(binnacle,weave,-.366,.811,-.534,.432,.032,.15);
 padded(binnacle,silver,-.366,.709,-.475,.388,.166,.019);
 padded(binnacle,black,-.366,.709,-.464,.384,.162,.016);
 const dial=texture(canvas2(768,320,()=>{}));
 const gps=texture(canvas2(448,268,()=>{}));dial.generateMipmaps=gps.generateMipmaps=false;
 dial.minFilter=gps.minFilter=T.LinearFilter;
 mesh(binnacle,new T.PlaneGeometry(.372,.152),flat(0xffffff,{map:dial}),-.366,.709,-.453);
 for(const x of [-.486,-.247]){
  ring(binnacle,fascia,x,.71,-.449,.061,.004);ring(binnacle,silver,x,.71,-.446,.062,.0015);
 }
 const console3=named(shell,'Center console • switchgear');
 padded(console3,suede,.01,.483,-.557,.324,.371,.181,.027);
 padded(console3,weave,.01,.574,-.462,.298,.188,.041,.018);
 padded(console3,silver,.01,.574,-.438,.267,.153,.008);
 mesh(console3,new T.PlaneGeometry(.257,.143),flat(0xffffff,{map:gps}),.01,.574,-.432);
 for(let i=-3;i<=3;i++){
  const x=.01+i*.04;
  padded(console3,black,x,.461,-.45,.035,.025,.048,.005);
  box(console3,i===0?amber:polar,x,.46,-.424,.011,.002,.001);
 }
 for(let i=0;i<3;i++){
  const x=-.081+i*.092;
  disk(console3,silver,x,.404,-.452,.034,.045);disk(console3,black,x,.404,-.426,.029,.012);
  ring(console3,i?polar:aqua,x,.404,-.418,.027,.0015);
  for(let j=0;j<16;j++){
   const a=j*PI/8;
   box(console3,suede,x+.033*Math.sin(a),.404+.033*Math.cos(a),-.438,.003,.003,.024);
  }
  badge(console3,['19°','A/C','21°'][i],x,.404,-.417,.043,.015);
 }
 padded(console3,weave,.014,.302,-.039,.271,.186,.886,.043);
 padded(console3,leather,.007,.405,.24,.246,.089,.42,.038);
 padded(console3,silver,.01,.394,-.218,.17,.025,.24);
 padded(console3,black,.01,.411,-.218,.136,.021,.214);
 const stick=named(shell,'Gear selector');
 mesh(stick,new T.CylinderGeometry(.018,.021,.143,20),silver,0,.473,-.192);
 sphere(stick,leather,0,.561,-.192,.042,.049,.043);
 sphere(stick,silver,0,.596,-.192,.033,.016,.034);
 for(let i=-1;i<=1;i++)box(stick,black,i*.013,.611,-.192,.002,.002,.026);
 box(stick,black,0,.611,-.192,.029,.002,.002);
 tube(console3,silver,[[-.122,.354,.145],[-.118,.441,.021],[-.117,.474,-.073]],.012);
 tube(console3,leather,[[-.119,.439,.018],[-.117,.474,-.073]],.021);
 for(let k=0;k<3;k++){
  const x=-.525+k*.148;
  padded(console3,silver,x,.282,-.826,.098,.156,.036).rotation.x=.32;
  for(let j=-2;j<3;j++)box(console3,black,x,.282+j*.024,-.798+j*.008,.082,.009,.008);
 }
 const wheel=named(shell,'Steering wheel • functional');
 wheel.position.set(-.365,.697,-.236);
 const rim=ring(wheel,leather,0,0,0,.171,.021,96);
 const p=rim.geometry.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)<-.128)p.setY(i,-.128+(p.getY(i)+.128)*.51);
 rim.geometry.computeVertexNormals();
 for(let i=0;i<122;i++){
  const a=i/122*TAU;
  const x=.157*Math.sin(a),y=.157*Math.cos(a);
  box(wheel,thread,x,y<-.128?-.128+(y+.128)*.51:y,.0158,.004,.0015,.0015).rotation.z=-a;
 }
 padded(wheel,amber,0,.17,.001,.02,.046,.046,.007);
 for(let s of [-1,1]){
  const x=.137*s;
  sphere(wheel,suede,.158*s,.016,0,.029,.071,.025);
  padded(wheel,silver,.106*s,-.002,0,.131,.048,.028).rotation.z=s*.121;
  padded(wheel,weave,.099*s,.002,.017,.089,.052,.022).rotation.z=s*.14;
  for(let j=-1;j<2;j++){
   const t=.1*s+j*.02;
   padded(wheel,black,t,.009,.031,.017,.022,.009,.003);
   box(wheel,polar,t,.009,.036,.009,.002,.001);
   if(j!==0)box(wheel,polar,t,.009,.036,.002,.009,.001);
  }
  padded(wheel,silver,s*.043,-.092,0,.021,.116,.018).rotation.z=s*.34;
  disk(wheel,s===1?amber:aqua,s*.077,-.036,.022,.011,.013);
  padded(wheel,fascia,x,.033,-.041,.033,.114,.017).rotation.z=s*.31;
  badge(wheel,s>0?'+':'−',x-.013*s,.071,-.03,.026,.016);
 }
 disk(wheel,silver,0,0,0,.067,.041);disk(wheel,black,0,0,.017,.064,.03);
 disk(wheel,weave,0,0,.029,.058,.013);
 badge(wheel,'APEX',0,.007,.037,.092,.026);
 badge(wheel,'67',0,-.015,.037,.038,.019,'#ff5428');
 disk(binnacle,suede,-.365,.655,-.357,.046,.2);
 const inner=named(shell,'Doors • floor • headliner');
 box(inner,suede,0,.164,0,1.77,.035,2.1);
 box(inner,black,0,.45,-.985,1.79,.587,.113);
 padded(inner,suede,0,.502,-.642,1.712,.223,.171);
 padded(inner,leather,0,1.176,-.208,1.44,.062,.123);
 padded(inner,black,0,.806,.964,1.53,.129,.72);
 box(inner,leather,0,1.163,.58,1.44,.071,.149);
 padded(inner,suede,0,1.194,.235,1.375,.034,.896,.014);
 padded(inner,suede,0,.536,.943,1.72,.811,.054);
 for(const s of [-1,1]){
  const side=s*.845;
  padded(inner,leather,side,.481,.072,.089,.542,1.622,.039);
  tube(inner,amber,[[side*.937,.66,-.583],[side*.937,.581,-.09],[side*.937,.586,.53]],.003);
  padded(inner,weave,side*.922,.49,.032,.082,.068,.608);
  padded(inner,silver,side*.918,.578,-.106,.037,.035,.137);
  tube(inner,suede,[[s*.833,.727,-1.029],[s*.764,.942,-.711],[s*.68,1.163,-.206],[s*.687,1.181,.626]],.048,10);
  tube(inner,suede,[[s*.726,.956,-.718],[s*.713,1.131,-.35],[s*.68,1.165,-.188]],.024,10);
  tube(inner,black,[[s*.749,.705,-.794],[s*.829,.762,-.767],[s*.894,.79,-.738],[s*1.061,.852,-.668]],.027,9);
  sphere(inner,suede,s*.838,.754,-.76,.084,.049,.078);
  tube(inner,leather,[[s*.7,1.151,.501],[s*.77,.959,.738],[s*.815,.764,.933]],.085,10);
  sphere(inner,suede,s*.829,.733,-1.024,.072,.077,.061);
  tube(inner,leather,[[s*.781,.727,-1.028],[s*.725,.942,-.706],[s*.647,1.153,-.202]],.011);
  padded(inner,black,s*.713,.935,.597,.086,.525,.116);
  const seat=named(shell,s===1?'Bucket • passenger':'Bucket • driver');
  seat.position.set(s*.381,0,.385);
  padded(seat,leather,0,.302,.008,.552,.161,.568,.072);
  padded(seat,weave,0,.662,.222,.507,.734,.102,.049).rotation.x=.16;
  padded(seat,suede,0,.641,.152,.39,.61,.082,.039).rotation.x=.16;
  padded(seat,leather,0,1.018,.241,.312,.221,.142,.058);
  const brand=badge(seat,'APEX   67',0,1.038,.163,.182,.047);brand.rotation.y=PI;
  for(let t of [-1,1]){
   padded(seat,leather,t*.218,.633,.096,.119,.66,.187,.055).rotation.x=.173;
   padded(seat,suede,t*.239,.367,-.041,.102,.123,.515,.047);
   tube(seat,thread,[[t*.167,.38,-.264],[t*.167,.403,.031],[t*.167,.57,.047],[t*.167,.93,.126]],.004);
   padded(seat,black,t*.099,.884,.164,.119,.063,.078);
   padded(seat,thread,t*.099,.637,.053,.05,.48,.012).rotation.x=.24;
   box(seat,silver,t*.099,.501,.002,.062,.041,.024);
  }
  for(let i=0;i<7;i++)padded(seat,leather,0,.38,-.24+i*.055,.342,.027,.045);
  batch(seat);
 }
 const mirrors=named(shell,'Rear view • three mirrors'),surfaces=[];
 function mirror(x,y,z,w,h,angle,lo,hi){
  const part=named(mirrors,'Mirror housing');part.position.set(x,y,z);part.rotation.y=angle;
  padded(part,black,0,0,0,w+.022,h+.023,.037,.013);
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
  for(let i=0;i<4;i++){uv.setX(i,lerp(hi,lo,uv.getX(i)));uv.setY(i,.155+uv.getY(i)*.67)}
  const m=flat(0xb9c6d6);m.name='Mirror glass';surfaces.push(m);
  mesh(part,geo,m,0,0,.019);
 }
 mirror(.016,1.103,-.369,.248,.075,-.174,.18,.82);
 tube(mirrors,black,[[.016,1.121,-.393],[.016,1.158,-.389],[.016,1.178,-.214]],.012);
 for(const s of [-1,1])mirror(s*1.065,.879,-.638,.209,.081,-s*.468,s===1?0:.71,s===1?.29:1);
 [dash,binnacle,console3,stick,wheel,inner].forEach(batch);
 const unit={shell,wheel,dial,gps,surfaces,stick};
 updateInstruments(unit,{v:0,steer:0,nitro:100},null);
 return unit;
}
function updateInstruments(unit,c,r){
 const v=km(c.v),gear=c.v<0?'R':Math.min(7,1+Math.floor(c.v/16));
 const rev=clamp(.17+mod(Math.abs(c.v),16)/20);
 unit.wheel.rotation.z=-c.steer*1.35;
 unit.stick.rotation.x=c.braking?.063:0;
 const x=unit.dial.image.getContext('2d');
 x.fillStyle='#070b11';x.fillRect(0,0,768,320);
 x.textAlign='center';
 for(const [cx,pct,label] of [[136,rev,'RPM'],[630,c.nitro/100,'N₂O']]){
  for(let i=0;i<=40;i++){
   const a=2.32+i*.12;
   x.strokeStyle=i>pct*40?'#2a3545':cx>400?'#2cfaff':i>30?'#ff3e1a':'#ffb32a';
   x.lineWidth=7;x.beginPath();x.arc(cx,158,102,a,a+.097);x.stroke();
   if(i%5===0){x.fillStyle='#dedfea';x.font='20px Russo';x.fillText(i/5,cx+Math.cos(a)*81,166+Math.sin(a)*81)}
  }
  x.strokeStyle='#ff4026';x.lineWidth=6;x.beginPath();x.moveTo(cx,158);x.lineTo(cx+95*Math.cos(2.32+pct*4.8),158+95*Math.sin(2.32+pct*4.8));x.stroke();
  x.font='21px Russo';x.fillStyle='white';x.fillText(label,cx,230);
 }
 x.fillStyle='#e7f2ff';x.font='102px Russo';x.fillText(v,384,174);
 x.font='28px Russo';x.fillStyle='#87dbff';x.fillText('КМ/Ч',384,209);
 x.fillStyle='#ff562f';x.font='50px Russo';x.fillText(gear,384,267);
 for(let i=0;i<16;i++){x.fillStyle=rev*16<i?'#202433':i<10?'#42ffb2':'#ff5b26';x.fillRect(239+i*18,23,14,12)}
 unit.dial.needsUpdate=true;
 const g=unit.gps.image.getContext('2d');
 g.fillStyle='#0c1522';g.fillRect(0,0,448,268);
 g.fillStyle='#16283a';for(let i=0;i<450;i+=26){g.fillRect(i,0,1,268);g.fillRect(0,i,448,1)}
 g.fillStyle='#ff6033';g.fillRect(15,18,6,32);g.font='28px Russo';g.fillStyle='white';
 g.fillText(r?r.track.name.toUpperCase():'APEX  67',34,44);
 if(r){
  g.drawImage($('map'),97,48,278,202);g.fillStyle='#50eaff';g.fillText('P'+r.rank,26,238);
 }else{
  g.strokeStyle='#66dcfc';g.lineWidth=4;g.beginPath();
  for(let i=0;i<440;i++)g.lineTo(i,149+54*Math.sin(i*.029)*Math.cos(i*.019));g.stroke();
  g.fillStyle='#72edff';g.fillText('CLUBSPORT',32,239);
 }
 unit.gps.needsUpdate=true;
}
class Cabin{
 constructor(design){
  const scene=this.scene=new T.Scene();
  this.camera=new T.PerspectiveCamera(67,1,.012,9);
  this.rear=new T.PerspectiveCamera(64,2.94,.1,1400);
  this.target=new T.WebGLRenderTarget(820,280);
  this.unit=cockpit(scene,design);
  for(const m of this.unit.surfaces)m.map=this.target.texture;
  scene.add(new T.HemisphereLight(0xfff6f1,0x656e86,1.69));
  const light=new T.DirectionalLight(0xffe6c6,1.76);light.position.set(-2,3,2);scene.add(light);
  const glow=new T.PointLight(0xff561a,.42,1.4);glow.position.set(-.32,.93,-.068);scene.add(glow);
 }
 draw(renderer,world,c,a,r,look,before){
  this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();
  const jolt=c.hit||0;
  this.camera.position.set(-.309-c.steer*.026,.987-jolt*.21+.002*Math.sin((r?.t||0)*22),.356+(c.burn?.038:0));
  this.camera.rotation.set(-.142+look.y,-.087+look.x,c.steer*.027,'YXZ');
  updateInstruments(this.unit,c,r);
  this.rear.position.copy(a.p).addScaledVector(a.dir,-1.87);this.rear.position.y+=1.36;
  this.rear.lookAt(this.rear.position.clone().addScaledVector(a.dir,-26));
  before?.();renderer.setRenderTarget(this.target);renderer.render(world,this.rear);renderer.setRenderTarget(null);
 }
}
