function iconMap(kind){
 return texture(canvas2(192,192,c=>{
  const color=colors[kind];
  c.save();c.translate(96,96);c.rotate(PI/4);
  c.shadowBlur=23;c.shadowColor=color;c.fillStyle='#0c1525ec';c.strokeStyle=color;c.lineWidth=7;
  c.beginPath();c.roundRect(-54,-54,108,108,14);c.fill();c.stroke();c.restore();
  c.strokeStyle='white';c.fillStyle='white';c.lineJoin='round';c.lineWidth=8;
  if(kind===1){
   c.beginPath();c.arc(90,105,24,0,TAU);c.fill();
   c.fillRect(92,75,15,12);c.beginPath();c.moveTo(100,77);c.lineTo(106,65);c.lineTo(118,68);c.stroke();
   c.fillStyle=color;c.beginPath();c.arc(123,63,7,0,TAU);c.fill();
  }else if(kind===2){
   for(let j=0;j<2;j++){c.beginPath();c.moveTo(68,95+25*j);c.lineTo(96,72+25*j);c.lineTo(124,95+25*j);c.stroke()}
  }else{
   const shape=new Path2D(kind===0?'M102 57L68 103H92L86 137L125 87H101Z':'M96 60Q110 70 123 71Q126 112 96 133Q66 112 69 71Q82 70 96 60Z');
   c.fill(shape);
  }
 }));
}
function smokeMap(){
 const rand=rnd(315);
 return texture(canvas2(128,128,c=>{
  for(let i=0;i<130;i++){
   let a=rand()*TAU,d=rand()*44,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d;
   const grad=c.createRadialGradient(x,y,0,x,y,18);
   grad.addColorStop(0,'rgba(235,236,242,.23)');grad.addColorStop(1,'rgba(215,217,225,0)');
   c.fillStyle=grad;c.fillRect(x-18,y-18,36,36);
  }
 }));
}
class Effects{
 constructor(scene,tr){
  this.tr=tr;this.scene=scene;
  const icons=colors.map((_,i)=>iconMap(i));
  this.items=tr.items.map(q=>{
   const o=group(scene),a=tr.at(q.s,q.d);o.position.copy(a.p);o.rotation.y=a.yaw;
   const sprite=new T.Sprite(new T.SpriteMaterial({map:icons[q.kind],depthWrite:false}));
   o.add(sprite);sprite.scale.setScalar(3.45);
   mesh(o,new T.RingGeometry(1.05,1.15,32),flat(colors[q.kind],{side:T.DoubleSide}),0,.051,0).rotation.x=-PI/2;
   return {o,sprite,q};
  });
  this.mines=Array.from({length:18},()=>{
   const o=group(scene);
   sphere(o,lit(0x201c2a),0,.19,0,.62,.22,.62);
   mesh(o,new T.TorusGeometry(.56,.07,6,24),flat(0xff3026),0,.25,0).rotation.x=PI/2;
   sphere(o,flat(0xff4116),0,.42,0,.23,.076,.23);return o;
  });
  const tex=smokeMap();
  this.puffs=Array.from({length:84},()=>{
   const o=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false}));
   scene.add(o);o.visible=false;return o;
  });
  const mat=flat(0x13131b,{transparent:true,opacity:.61,depthWrite:false});
  this.marks=Array.from({length:130},()=>{
   const o=mesh(scene,new T.PlaneGeometry(.245,1),mat);o.visible=false;return o;
  });
  this.ip=0;this.im=0;this.timer=0;
 }
 draw(r,dt){
  const tr=this.tr;
  for(const {o,sprite,q} of this.items){
   const dis=tr.gap(q.s,r.player.s);
   o.visible=!q.cd&&Math.abs(dis)<250;
   sprite.position.y=1.69+.22*Math.sin(r.t*3+q.s);
  }
  this.mines.forEach((o,i)=>{
   const m=r.mines[i];o.visible=!!m;
   if(m){o.position.copy(tr.at(m.s,m.d,0,m.f).p);o.scale.y=1+.28*Math.sin(r.t*13)}
  });
  for(const p of this.puffs)if(p.visible){
   p.life+=dt;p.position.addScaledVector(p.vel,dt);
   p.scale.setScalar(p.initial+p.life*2.35);
   p.material.opacity=Math.max(0,p.alpha*(1-p.life/1.49));
   if(p.life>1.49)p.visible=false;
  }
  this.timer-=dt;
  if(this.timer>0)return;
  const span=Math.min(.09,.036-this.timer);this.timer=.035;
  for(const c of r.cars){
   if(c.out||c.air||Math.abs(tr.gap(c.s,r.player.s))>90)continue;
   if(!c.drifting&&!c.crash&&!c.stun&&!(c.braking&&c.v>36)&&!(c.burn&&c.v<28))continue;
   for(const side of [-.89,.89]){
    const loc=tr.at(c.s-1.42,c.d-c.yaw*1.38+side,.055,c.f);
    const p=this.puffs[this.ip++%this.puffs.length];p.visible=true;p.life=0;
    p.position.copy(loc.p);p.position.y+=.13;
    p.vel=loc.dir.clone().multiplyScalar(c.v*.17).addScaledVector(loc.right,side*Math.random()*1.28);p.vel.y=.84+Math.random();
    p.alpha=c.drifting?.72:.48;p.initial=.75+Math.random()*.54;p.material.rotation=Math.random()*TAU;
    const o=this.marks[this.im++%this.marks.length];o.visible=true;
    o.position.copy(loc.p);o.rotation.set(loc.pitch-PI/2,loc.yaw-Math.atan2(c.side,Math.max(1,c.v)),0,'YXZ');
    o.scale.y=Math.max(.31,span*c.v*1.32);
   }
  }
 }
}
function disposeScene(scene){
 if(!scene)return;
 const seen=new Set();
 scene.traverse(a=>{
  if(a.geometry)a.geometry.dispose();
  if(a.shadow)a.shadow.dispose();
  if(a.customDepthMaterial)a.customDepthMaterial.dispose();
  if(a.isInstancedMesh)a.dispose();
  if(a.material&&!seen.has(a.material)){
   seen.add(a.material);
   if(a.material.map&&!a.material.map.isRenderTargetTexture)a.material.map.dispose();
   a.material.dispose();
  }
 });
}
class Graphics{
 constructor(){
  this.gpu=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true,powerPreference:'high-performance'});
  this.gpu.shadowMap.type=T.PCFSoftShadowMap;
  this.camera=new T.PerspectiveCamera(60,1,.09,1400);
  this.look={x:0,y:0};this.inside=false;
  this.angle=.98;this.drag=false;this.last=0;this.zoom=0;
  this.resize();
 }
 resize(){
  const aspect=innerWidth/innerHeight;
  this.camera.aspect=aspect;this.camera.updateProjectionMatrix();
  this.gpu.setPixelRatio(Math.min(devicePixelRatio,[.72,1.16,1.8][cfg.quality],Math.sqrt([900000,2050000,3950000][cfg.quality]/(innerWidth*innerHeight))));
  this.gpu.setSize(innerWidth,innerHeight,false);
  this.gpu.shadowMap.enabled=!!this.env?.key.castShadow&&cfg.quality>0;
 }
 clear(){
  this.hero?.uniforms.art.value.dispose();
  this.hero=null;disposeScene(this.scene);
  if(this.env)this.env.rt.horizonMap.value.dispose();
  if(this.cabin){disposeScene(this.cabin.scene);this.cabin.target.dispose();this.cabin=null}
  this.visibility=null;this.fx=null;this.props=null;this.models=[];this.scene=null;this.env=null;this.look.x=this.look.y=0;this.inside=false;
 }
 preview(){createShowcase(this)}
 spin(dt){moveShowcase(this,dt)}
 build(r){
  this.clear();
  const scene=this.scene=new T.Scene(),garage=!r;
  const env=this.env=new Environment(scene,garage?0:r.track.id,garage);
  if(garage){
   this.angle=.97;this.last=performance.now();
   const g=new T.PlaneGeometry(80,240);g.rotateX(-PI/2);
   mesh(scene,g,lit(0x161924,27));
   scene.fog=new T.FogExp2(0x191b29,.032);
   const studio=new T.Group();scene.add(studio);
   const wall=lit(0x20212d,15),strip=flat(0xff5634),light=flat(0xffdac2);
   for(let j=0;j<4;j++){
    const z=4+j*1.72;
    box(studio,wall,0,3,z,17,.14,.12);
    box(studio,j%3?light:strip,0,3.54,z,15,.045,.045);
    for(let k of [-1,1])box(studio,wall,7.6*k,1.4,z,.15,3,.12);
   }
   box(studio,wall,0,3.8,11,45,8,.35);
   for(let i=0;i<4;i++)box(studio,i===3?light:strip,0,.59+i*.16,10.76,31,.036,.08);
   batch(studio);
   const base=lit(0x191b25,52);
   mesh(scene,new T.CylinderGeometry(3.9,4,.16,80),base,0,-.076,0);
   for(const radius of [3.58,3.8])mesh(scene,new T.RingGeometry(radius,radius+.024,96),flat(0xff6441),0,.012,0).rotation.x=-PI/2;
   const kit=trial||cfg.cars[cfg.car];
   this.models=[makeCar(scene,cfg.car,carPaint(cfg.car,kit),true,env,kit)];
  }else{
   landscape(scene,r.track,env);this.visibility=new Visibility(scene);
   this.fx=new Effects(scene,r.track);
   this.props=new Props(scene,r);
   this.models=r.field.map((c,i)=>{
    const col=c.kit?carPaint(c.model,c.kit):i?['','#ff321b','#ffb416','#0094ff','#83d719','#b63fff'][i]:carPaint(c.model);
    const obj=makeCar(scene,c.model,col,!i,env,c.kit);
    for(const a of obj.body.children[0].children)a.castShadow=true;
    const color=new T.Color(col);env.rt.paintRT.value[i].set(color.r,color.g,color.b,1);
    return obj;
   });
  }
  this.zoom=0;this.resize();
 }
 showroom(dt){
  const cam=this.camera;
  this.models[0].root.visible=!this.inside;
  if(this.inside){
   this.cabin??=new Cabin(cfg.car);
   const c={steer:0,nitro:100,v:0};
   cam.position.set(-.309,.987,.356);
   cam.fov=67;cam.rotation.set(-.142+this.look.y,-.087+this.look.x,0,'YXZ');cam.updateProjectionMatrix();
   this.cabin.draw(this.gpu,this.scene,c,{p:new V(),dir:new V(0,0,-1)},null,this.look);
   this.gpu.render(this.scene,cam);this.paintCabin();return;
  }
  cam.fov=34;cam.updateProjectionMatrix();
  const z=(Math.max(7.75,15.25/cam.aspect)+(workshop?.35:0))*(cfg.car===5&&(trial||installed()).wing===4?1.24:cfg.car>=4?1.14:1);
  if(!workshop&&!this.drag&&performance.now()-this.last>2600)this.angle+=dt*.118;
  this.models[0].root.rotation.y=-this.angle;
  const shift=Math.min(1.82,z*cam.aspect*.086);
  cam.position.set(shift,cfg.car>=4?2.54:1.97,-z);cam.lookAt(shift,(workshop?.31:.46)+(cfg.car>=4?.34:0),0);
  this.env.sky.position.copy(cam.position);
  this.env.update(this.models);
  this.gpu.render(this.scene,cam);
 }
 paintCabin(){
  this.gpu.autoClear=false;this.gpu.clearDepth();this.gpu.render(this.cabin.scene,this.cabin.camera);
  this.gpu.autoClear=true;
 }
 race(r,dt){
  const p=r.player,cam=this.camera,mode=held('KeyQ')?5:cfg.cam;
  const a=r.track.at(p.s,p.d,p.h,p.f);
  r.field.forEach((c,i)=>{
   if(c.out){this.models[i].root.visible=false;this.models[i].root.position.y=-500;return}
   const loc=i?r.track.at(c.s,c.d,c.h,c.f):a;
   const {root,body,shadow,tail,wheels,flames,shield,pivot,cabin}=this.models[i];
   pivot.rotation.set(0,0,0);
   if(c.trick){
    const k=clamp(c.trick.age/c.trick.duration);
    const angle=c.trick.sign*TAU*(k-Math.sin(TAU*k)*.11);
    if(c.trick.axis==='diagonal')pivot.quaternion.setFromAxisAngle(new V(-.71,.14,.69).normalize(),angle);
    else pivot.rotation[c.trick.axis]=angle;
   }
   if(cabin)cabin.wheel.rotation.z=-c.steer*1.35;
   root.position.copy(loc.p);root.rotation.set(loc.pitch,loc.yaw,0,'YXZ');
   root.visible=i?Math.abs(r.track.gap(c.s,p.s))<310:![1,4,5].includes(mode);
   body.rotation.set((c.air?c.vy*.012:c.ramp)+(c.braking?-.018:0),-c.yaw+c.spin,c.roll,'YXZ');
   body.position.y=c.hit?-.036*Math.sin(c.hit*20):0;
   shadow.position.y=.045-c.h;shadow.material.opacity=clamp(1-c.h*.135,.17,1);
   tail.color.set(c.braking?0xff7350:0xff1529);
   this.env.rt.paintRT.value[i].w=c.braking?2.4:1;
   wheels.forEach((w,j)=>{
    const s=j<2?-1:1,z=j%2?1.42:-1.43;
    w.position.set(.935*s,.362,z).applyEuler(body.rotation);
    w.rotation.y=body.rotation.y-(j%2?0:c.steer*.27);w.rotation.x-=c.v*dt/.36;
   });
   for(const f of flames){f.visible=c.burn;f.scale.z=.85+Math.random()*.53}
   shield.visible=!!c.shield&&(i!==0||mode!==2);
  });
  this.env.update(this.models);this.fx.draw(r,dt);
  this.zoom=damp(this.zoom,p.burn?6:0,5,dt);
  cam.fov=[58,69,65,58,66,64][mode]+this.zoom+clamp(p.v/80)*5;cam.updateProjectionMatrix();
  const [offset,height,aim]=[[7.97,3.09,.73],[.06,1.04,.81],[-1.16,1.08,-1.2],[10.9,5.36,1.12],[-2.25,.515,.66],[0,2.48,1]][mode];
  const lift=p.model<4?0:p.model===4?.43:.77;
  const rel=mode===1?-.29:0, fwd=mode===5?-1:1;
  const follow=mode===0||mode===3;
  const target=r.track.at(p.s+(follow?14:23)*fwd,p.d+rel,p.h*(follow?.65:1)+aim+lift*.54,p.f);
  const chase=r.track.at(p.s-offset,p.d+rel+(follow?p.yaw*2.3:0),Math.max(height+(mode===4?0:lift)+p.h*(follow?.76:1),p.h+1.12*(follow?1:0)),p.f);
  cam.position.copy(chase.p);
  if(mode===2){
   const root=this.models[0];
   cam.position.copy(new V(0,height+lift*.72,p.model===5?-1.86:offset).applyEuler(root.body.rotation).applyEuler(root.root.rotation).add(root.root.position));
  }
  if(mode===1||mode===2)target.p.addScaledVector(a.right,p.yaw*6.2);
  if(p.hit>0)cam.position.y-=p.hit;
  if(r.flash>0)cam.position.x+=r.flash*(Math.random()-.5)*.24;
  cam.lookAt(target.p);cam.rotateZ(-p.roll*.46);
  this.env.sky.position.copy(cam.position);
  this.props.draw(r);
  if(mode===1){
   cam.rotateY(this.look.x);cam.rotateX(this.look.y-.08);
   this.cabin??=new Cabin(p.model);
   if(p.trick)cam.quaternion.multiply(this.models[0].pivot.quaternion);
   this.cabin.draw(this.gpu,this.scene,p,a,r,this.look,()=>this.visibility.prepare(cam,this.env,this.cabin.rear));
  }
  if((mode===2||mode===4)&&p.trick)cam.quaternion.multiply(this.models[0].pivot.quaternion);
  if(mode!==1)this.visibility.prepare(cam,this.env);
  // Cabin mirror and windshield share the same light and world transforms.
  this.gpu.shadowMap.autoUpdate=mode!==1;
  this.gpu.render(this.scene,cam);
  this.gpu.shadowMap.autoUpdate=true;
  if(mode===1)this.paintCabin();
 }
}
