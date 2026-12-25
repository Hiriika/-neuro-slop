function locate(o,a){
 o.position.copy(a.p);o.rotation.set(a.pitch,a.yaw,0,'YXZ');return o;
}
function bridges(scene,tr,env,shadow){
 const rail=lit(0x8995ab,43),concrete=lit(0x536076,4),carbon=lit(0x222535);
 const lime=flat(0x46ffd1),gold=flat(0xff9b21);
 const block=group(scene),batchMat=env.road();
 for(const f of tr.forks){
  const span=f.end-f.start;
  for(const lower of [false,true]){
   const get=(u,x,y)=>tr.at(f.start+span*u,x,y,lower?f:null);
   function ribbon(x,y,w,h,mat,from=0,to=1,repeat=1){
    const n=Math.ceil((to-from)*span/1.9);
    const rows=Array.from({length:n+1},(_,i)=>{
     const t=lerp(from,to,i/n);return [get(t,x,y).p.toArray(),get(t,w,h).p.toArray()];
    });
    const obj=skin(scene,mat,rows),uv=obj.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*repeat);
    return obj;
   }
   if(lower){
    const road=ribbon(-9,-.028,9,-.028,batchMat,0,1,f.len/24);
    road.renderOrder=1;
    ribbon(-9,-.019,9,-.019,shadow).receiveShadow=true;
   }
   ribbon(-9,-.8,9,-.8,concrete).castShadow=true;
   for(const side of [-1,1]){
    const x=side*9.02,ink=lower?lime:gold;
    ribbon(x,-.81,x,-.054,concrete);
    const from=side===(lower?-f.side:f.side)?.152:0;
    const to=side===(lower?f.side:-f.side)?.848:1;
    ribbon(x,-.04,x,.67,carbon,from,to);
    ribbon(x-side*.026,.17,x-side*.026,.29,ink,from,to);
    ribbon(x,.67,x+side*.36,.67,rail,from,to);
    ribbon(x,.69,x,.76,ink,from,to);
    for(let i=1;i<44;i++){
     const t=i/44;
     if(t<=from||t>=to)continue;
     const a=get(t,x,.44);
     box(block,rail,...a.p.toArray(),.25,1.05,.25).rotation.y=a.yaw;
     if(t>.18&&t<.82&&(lower||Math.abs(t-.5)>.102)&&i%3===0){
      const b=get(t,side*6.86,-48.65);
      box(block,concrete,...b.p.toArray(),1.27,96,1.98).rotation.y=b.yaw;
     }
    }
   }
  }
  for(const k of [-101,-16]){
   const gate=locate(group(scene),tr.at(f.start+k));
   for(const side of [-1,1]){
    const cut=side===f.side;
    const mat=labelMat(cut?'СРЕЗКА   −'+f.saving+' М':'МОСТ',cut?'#62ffd3':'#ffb74c','#101725',768,144,.57);
    box(gate,carbon,side*9.68,3.8,0,.24,7.63,.24);
    box(gate,cut?lime:gold,side*4.43,6.52,0,8.75,.13,.26);
    mesh(gate,new T.PlaneGeometry(8.76,1.62),mat,side*4.43,7.4,0);
    if(cut){
     for(let j=0;j<3;j++){
      const arrow=locate(group(scene),tr.at(f.start+k-4-j*6,side*4.35,.052));
      for(const dir of [-1,1])box(arrow,lime,dir*.69,0,0,1.94,.014,.29).rotation.y=-dir*.66;
     }
    }
   }
  }
 }
 batch(block);
}
// Each variant shares its meshes with other objects of the same family.
function makeProp(kind,v){
 const g=new T.Group();
 const paint=lit([0xf54d14,0xffac14,0xff3322,0xf87619][v]),white=flat(0xfff9df),
  dark=lit(0x151825),steel=lit(0x7d8290),wood=lit([0xc29154,0xad6d3e,0xe6b781,0xad7e5d][v]),
  blue=lit([0x14749e,0xba382f,0x15886b,0xf19028][v]);
 const B=(...a)=>box(g,...a);
 const can=(m,y,a,b,h)=>mesh(g,new T.CylinderGeometry(a,b,h,22),m,0,y,0);
 switch(kind){
  case 0:
   B(dark,0,.052,0,.66,.097,.66);can(paint,.46,.046,.273,.78);
   for(let i=0;i<=v%2;i++)can(white,.38+.218*i,.177-.063*i,.209-.063*i,.109);
   can(dark,.854,.033,.036,.01);break;
  case 1:
   for(let s of [-1,1]){
    B(dark,s*1.14,.083,0,.35,.15,.68);B(steel,s*1.14,.58,0,.085,1.1,.12);
    B(paint,s*1.14,1.2,0,.17,.19,.15);
   }
   for(let i=0;i<2;i++){
    B(white,0,.46+.49*i,0,2.77,.277,.15);
    for(let j=-4;j<=4;j++)B(paint,j*.304,.46+.49*i,0,.155,.29,.167).rotation.z=.44;
   }break;
  case 2:
   can(blue,.55,.44,.44,1.08);can(steel,1.098,.431,.44,.04);
   for(const y of [.04,.34,.76,1.09])can(dark,y,.462,.462,.041);
   can(white,.55,.445,.445,.238);
   B(paint,0,.55,.447,.143,.143,.021).rotation.z=.78;break;
  case 3:
   for(let i=0;i<2;i++){
    const x=i?.1:-.09,y=i?.894:.311,w=i?.84:1.04;
    B(wood,x,y,0,w,.57,.79);
    B(white,x,y,0,.12,.58,.805);B(white,x+w*.25,y+.036,.399,.18,.13,.02);
    for(let j=0;j<5;j++)B(dark,x+w*.2+.021*j,y+.05,.415,.012,.078,.01);
   }break;
  case 4:
   for(let i=0;i<3;i++){
    const y=.16+i*.304;can(dark,y,.55,.55,.29);can(v%2?white:paint,y,.553,.553,.06);
    mesh(g,new T.TorusGeometry(.426,.118,8,24),dark,0,y+.045,0).rotation.x=PI/2;
   }break;
  case 5:
   B(paint,0,.23,0,2.4,.46,.75);B(paint,0,.55,0,2.4,.52,.36);
   for(let i=-2;i<=2;i++)B(white,i*.416,.613,0,.246,.24,.374).rotation.z=.42;
   for(const x of [-.9,.9])B(dark,x,.039,0,.238,.124,.77);break;
  case 6:
   B(wood,0,.51,0,1,1,1);
   for(const s of [-1,1]){
    for(let j=0;j<5;j++)B(dark,0,.1+j*.2,s*.502,1,.014,.008);
    for(let j of [-1,1])B(wood,j*.446,.515,s*.51,.094,1.02,.08);
    B(wood,0,.51,s*.529,.104,1.34,.067).rotation.z=.76;
    B(steel,0,.51,s*.563,.08,.08,.018);
   }break;
  case 7:
   can(dark,.068,.25,.29,.132);can(paint,.64,.097,.14,1.11);
   for(let i=0;i<3;i++)can(white,.66+i*.172,.125,.129,.087);
   sphere(g,white,0,1.21,0,.108,.073,.108);break;
  case 8:
   for(const x of [-.25,.25]){
    B(blue,x,.297,0,.45,.58,.367);B(blue,x,.698,0,.306,.054,.086);
    B(blue,x+.134,.605,0,.051,.172,.074);B(dark,x-.117,.607,0,.12,.126,.15);
    B(white,x,.323,.189,.246,.196,.016);
   }break;
  case 9:
   B(dark,0,.076,0,1.37,.15,.64);B(steel,0,.56,0,.104,1,.09);
   B(paint,0,1.11,0,1.59,.78,.08);
   for(let x of [-.51,0,.51])for(let s of [-1,1])B(dark,x,1.11+s*.154,.05,.156,.429,.027).rotation.z=s*.74;
 }
 batch(g);g.children.forEach(o=>o.castShadow=true);return g;
}
class Props{
 constructor(scene,r){
  const templates=new Map();
  this.all=r.obstacles.map(o=>{
   const k=o.kind*4+o.variant;
   if(!templates.has(k))templates.set(k,makeProp(o.kind,o.variant));
   const obj=templates.get(k).clone(),a=r.track.at(o.s,o.d,.014,o.f);
   scene.add(obj);obj.scale.setScalar(o.size);locate(obj,a);obj.rotation.y+=o.twist;
   return {obj,a,o};
  });
 }
 draw(r){
  for(const {obj,a,o} of this.all){
   const t=r.t-o.hit,broken=o.until>r.t;
   obj.visible=Math.abs(r.track.gap(o.s,r.player.s))<220&&(!broken||t<1.6);
   if(!obj.visible)continue;
   locate(obj,a);obj.rotation.y+=o.twist;
   if(broken){
    obj.position.addScaledVector(a.dir,o.speed*.35*t).addScaledVector(a.right,o.dir*8*t);
    obj.position.y+=t*(8-7*t);obj.rotation.x+=t*7;obj.rotation.z+=t*o.dir*5;
   }
  }
 }
}
