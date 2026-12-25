function slice(img,x,y,w,h){
 return canvas2(w,h,c=>c.drawImage(img,x,y,w,h,0,0,w,h));
}
let asphaltTexture;
function asphalt(){
 if(asphaltTexture)return asphaltTexture.clone();
 const random=rnd(678);
 return asphaltTexture=texture(canvas2(1024,1024,(c,w,h)=>{
  const data=c.createImageData(w,h);
  for(let i=0;i<w*h;i++){
   const x=i%w,y=i>>10;
   let n=(random()+random()-1)*62+random()*16;
   let v=79+n+Math.sin(x*.98)*3+Math.sin(x*.04)*2+Math.cos(y*.14+x*.015)*3;
   if(Math.abs(x%256-128)>109)v-=10;
   data.data.set([v-7,v-4,v,255],i*4);
  }
  c.putImageData(data,0,0);
  for(let j=0;j<3200;j++){
   c.fillStyle=random()>.5?'#07081015':'#edf1ff0b';
   c.fillRect(random()*w,random()*h,random()*3,random()*118);
  }
  for(let x of [51,267,511,757,972]){
   c.fillStyle=x===511?'#edb554':'#eee9df';
   for(let j=0;j<2;j++)c.fillRect(x-4,j*512,x===511?6:9,(x<70||x>950||x===511)?512:188);
   if(x===511)c.fillRect(519,0,6,1024);
  }
  for(let i=0;i<6200;i++){
   c.fillStyle='#25262b40';c.fillRect(random()*w,random()*h,random()*4,random()*9);
  }
  for(const x of [0,992]){
   for(let j=0;j<8;j++){
    c.fillStyle=j%2?'#f5f1ed':'#e33420';c.fillRect(x,j*128,32,128);
   }
  }
 }));
}
const skyFn=`
 uniform sampler2D horizonMap;
 uniform vec3 tint;
 vec3 skyAt(vec3 d){
   float u=fract(.5+atan(d.x,-d.z)/6.283185+.039);
   float v=clamp(.115+asin(clamp(d.y,-.99,.99))*1.16,.01,.99);
   vec3 col=texture2D(horizonMap,vec2(u,v)).rgb;
   col=mix(col,texture2D(horizonMap,vec2(1.-u,v)).rgb,.5*smoothstep(.467,.5,abs(u-.5)));
   return col*tint;
 }
`;
// A single reflected ray per asphalt fragment. Intersect oriented vehicle
// proxies in local coordinates using the slab method, retaining the nearest hit.
const rays=`
 uniform vec4 carsRT[6];
 uniform vec4 paintRT[6];
 uniform bool rayOn;
 uniform float wet;
 uniform vec3 sunColor;
 uniform vec3 sunDir;
 vec3 traceRoad(vec3 o,vec3 r,vec3 background){
   float nearT=70.;
   vec3 col=background;
   for(int i=0;i<6;i++){
     vec3 q=o-carsRT[i].xyz;
     if(dot(q,q)>4900.)continue;
     float a=carsRT[i].w;
     mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
     q.xz=rot*q.xz;
     vec3 d=r;d.xz=rot*d.xz;
     vec3 inv=1./(d+vec3(.00001));
     vec3 bounds=vec3(1.,.47,2.24);
     vec3 lo=(-bounds-q)*inv,hi=(bounds-q)*inv;
     vec3 mn=min(lo,hi),mx=max(lo,hi);
     float t=max(max(mn.x,mn.y),mn.z);
     if(t>0. && t<nearT && t<min(min(mx.x,mx.y),mx.z)){
       nearT=t;vec3 p=q+t*d;
       float body=1.-smoothstep(.76,1.,abs(p.x))*smoothstep(.16,.45,p.y);
       col=mix(background,paintRT[i].rgb*clamp(.29+p.y,0.,.68),body*.76);
       if(abs(p.z)>2.22&&abs(p.x)>.28&&abs(p.y-.13)<.09)
         col=p.z>0.?vec3(2.3,.01,.016)*paintRT[i].w:vec3(2.,2.2,2.4);
     }
   }
   return mix(col,background,smoothstep(16.,62.,nearT));
 }
`;
class Environment{
 constructor(scene,id,garage=false){
  this.id=id;this.scene=scene;this.garage=garage;
  const image=assets.sky;
  const row=[0,1,1,2,0,2][id];
  const panorama=texture(slice(image,0,Math.floor(image.height/3*row)+2,image.width,Math.floor(image.height/3)-4));
  const tint=new T.Color([0xffffff,0xffffff,0x68b4fc,0xffeee0,0x654482,0xe1ecff][id]);
  this.sun=new V(-.245,.108,-.97).normalize();
  this.rt={
   horizonMap:{value:panorama},tint:{value:tint},
   rayOn:{value:cfg.ray},carsRT:{value:[]},paintRT:{value:[]},
   wet:{value:[.56,.19,.67,.15,.86,.37][id]},
   sunDir:{value:this.sun},sunColor:{value:new T.Color([0xffab68,0xfff9ef,0x3e97ff,0xffca8a,0xce39cd,0xffddbc][id])}
  };
  for(let i=0;i<6;i++){
   this.rt.carsRT.value.push(new T.Vector4(0,-300,0,0));
   this.rt.paintRT.value.push(new T.Vector4(1,1,1,1));
  }
  this.shade=texture(canvas2(128,128,c=>{
   c.filter='blur(8px)';c.fillStyle='#000e';c.fillRect(22,16,84,96);
   c.filter='blur(2px)';c.fillStyle='#000d';c.fillRect(29,22,70,84);
  }));
  const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:this.rt,
   vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:skyFn+`varying vec3 v;void main(){gl_FragColor=vec4(skyAt(normalize(v)),1.);
   #include <colorspace_fragment>
   }`});
  this.sky=mesh(scene,new T.SphereGeometry(1100,48,32),skyMat);
  this.sky.renderOrder=-10;this.sky.frustumCulled=false;
  scene.fog=new T.FogExp2([0xf4a48a,0xb7d2df,0x2995c7,0xf3b682,0x532462,0xb3cadb][id],[.0029,.0038,.007,.0036,.0039,.0036][id]);
  const hemi=new T.HemisphereLight([0xffeceb,0xf5faff,0xabeaff,0xffe6ce,0x9ca9ff,0xfffbfd][id],0x7d8293,id===4?.96:1.55);
  const key=this.key=new T.DirectionalLight(this.rt.sunColor.value,id===4?1:2.55);
  key.position.set(-5,7,-9);
  const fill=new T.DirectionalLight(id===4?0x4edcff:0xe9f0ff,.85);fill.position.set(6,4,4);
  scene.add(hemi,key,key.target,fill);
 }
 finish(color,shine){
  const mat=lit(color,92,0xaaaab4,{side:T.DoubleSide});
  mat.customProgramCacheKey=()=>''+shine;
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,this.rt);
   s.fragmentShader=skyFn+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    vec3 r=reflect(-eye,n);
    vec3 env=skyAt(r);
    env=mix(vec3(.018,.021,.033),env,smoothstep(-.12,.05,r.y));
    float width=abs(r.y-.37-.08*sin(4.*r.x+2.*r.z));
    env+=vec3(.95,.94,1.)*(1.-smoothstep(.0,.032,width))*.47;
    env+=vec3(.62,.67,.85)*smoothstep(.55,.95,r.y);
    float coef=${shine}+.48*pow(1.-max(0.,dot(n,eye)),4.);
    outgoingLight=mix(outgoingLight,env,clamp(coef,.09,.91));
    #include <opaque_fragment>
   `);
  };return mat;
 }
 road(){
  const m=asphalt();m.wrapT=T.RepeatWrapping;
  const mat=flat(0xffffff,{map:m,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,this.rt);
   s.vertexShader='varying vec3 wp;varying vec3 wn;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    wp=position;wn=normal;
   `);
   s.fragmentShader='varying vec3 wp;varying vec3 wn;\n'+skyFn+rays+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 dir=normalize(wp-cameraPosition);
    vec3 normalW=normalize(wn);if(normalW.y<0.)normalW*=-1.;
    vec2 noise=min(texture2D(map,vMapUv*vec2(.74,1.17)).rg,vec2(.15))-.071;
    vec3 rd=reflect(dir,normalize(normalW+vec3(noise.x,0.,noise.y)*.28));
    vec3 reflection=skyAt(rd);
    float spec=pow(max(0.,dot(rd,sunDir)),97.);
    reflection=reflection*.45+spec*sunColor*1.6;
    float lateral=abs(vMapUv.x-.5)*2.;
    float grain=clamp(dot(noise,vec2(2.)),0.,.68);
    ${this.id===4?`
     float band=sin(6.*vMapUv.y+noise.x*4.+lateral*3.+sin(wp.x*.5+wp.z*.24))*.5+.5;
     reflection=mix(vec3(.015,.13,.33),vec3(.39,.01,.16),band)*(.16+lateral+grain);
    `:''}
    if(rayOn)reflection=traceRoad(wp,rd,reflection);
    float f=clamp(wet*(.23+pow(1.-abs(dot(dir,normalW)),3.)),0.,.81);
    outgoingLight=outgoingLight*(.68+.19*sin(wp.x*.27+wp.z*.088))+.006;
    outgoingLight=mix(outgoingLight,reflection,f)*(1.-.52*smoothstep(.78,.97,lateral));
    #include <opaque_fragment>
   `);
  };return mat;
 }
 update(cars){
  this.rt.rayOn.value=cfg.ray;
  if(this.key.castShadow){
   const light=this.key,src=cars[0].root,dir=new V(0,0,-34).applyEuler(src.rotation);
   const center=src.position.clone().add(dir);
   light.target.position.copy(center);
   light.position.copy(center).add(this.lightOffset);
  }
  cars.forEach(({root,body},i)=>{
   let c=this.rt.carsRT.value[i];c.copy(root.position);c.y+=.59;c.w=root.rotation.y+body.rotation.y;
  });
 }
}
function instances(scene,geo,mat,queue){
 if(!queue.length)return;
 const obj=new T.InstancedMesh(geo,mat,queue.length),tmp=new T.Object3D();
 queue.forEach(([p,x,y,z,yaw=0,color,roll=0],i)=>{
  tmp.position.copy(p);tmp.rotation.set(0,yaw,roll);tmp.scale.set(x,y,z);tmp.updateMatrix();
  obj.setMatrixAt(i,tmp.matrix);if(color!=null)obj.setColorAt(i,new T.Color(color));
 });
 scene.add(obj);obj.castShadow=true;return obj;
}
function tile(img,k,margin=3){
 const w=img.width/2,h=img.height/2;
 const tex=texture(slice(img,w*(k%2)+margin,h*Math.floor(k/2)+margin,w-2*margin,h-2*margin));
 tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
 return tex;
}
// Blend three projections in world space so the rock grain crosses mesh seams.
function rocky(map,size,color=0xffffff,ice=false){
 const mat=lit(color,ice?86:3,ice?0xaaaaee:0x151515,{map,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>String(size);
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 rockPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec4 rp=vec4(position,1.);
   #ifdef USE_INSTANCING
    rp=instanceMatrix*rp;
   #endif
   rockPos=(modelMatrix*rp).xyz;
  `);
  s.fragmentShader='varying vec3 rockPos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 norm=abs(normalize(cross(dFdx(rockPos),dFdy(rockPos))));
   vec3 ratios=pow(norm,vec3(3.));
   ratios/=max(.001,ratios.x+ratios.y+ratios.z);
   vec3 c=rockPos/${size.toFixed(2)};
   vec3 detail=texture2D(map,c.zy).rgb*ratios.x+texture2D(map,c.xz).rgb*ratios.y+texture2D(map,c.xy).rgb*ratios.z;
   diffuseColor.rgb*=detail;
  `);
 };return mat;
}
function seaMaterial(){
 const m=flat(0xffffff);
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 p;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    p=(modelMatrix*vec4(position,1.)).xyz;
  `);
  s.fragmentShader='varying vec3 p;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 d=normalize(p-cameraPosition);
    float v=sin(p.x*1.6+sin(p.z*.88)+cos(p.z*1.4))*cos(p.z*.87+sin(p.x*.2));
    float u=sin(p.x*3.1+v*1.3)*sin(p.z*2.52+v);
    outgoingLight=mix(vec3(.024,.077,.139),vec3(.28,.11,.14),.5+.43*v+.29*u);
    outgoingLight+=vec3(1.,.51,.13)*pow(max(0.,dot(d,normalize(vec3(-.25,.04*v,-.97)))),32.)*(.92+u+v);
    #include <opaque_fragment>
  `);
 };return m;
}
function landscape(scene,tr,env){
 const id=tr.id,miami=id===0,pines=id===1||id===5,cave=id===2,city=id===4;
 const random=rnd(127+id),n=tr.n;
 function strip(left,right,h1,h2,mat,reps=1){
  const rows=[];
  for(let k=0;k<=n;k++){
   const a=tr.at(k*tr.step,left,h1),b=tr.at(k*tr.step,right,h2);
   rows.push([a.p.toArray(),b.p.toArray()]);
  }
  const m=skin(scene,mat,rows);
  if(Math.abs(left)>8.95&&left*right>0){
   const idx=m.geometry.index.array,kept=[];
   for(let j=0;j<idx.length;j+=6){
    if(!tr.fork(j/6*tr.step,3))kept.push(...idx.subarray(j,j+6));
   }
   m.geometry.setIndex(kept);
  }
  if(reps!==1){
   const uv=m.geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*reps);
  }
  return m;
 }
 strip(-9,9,0,0,env.road(),Math.round(tr.len/24));
 // Light follows the race so that the texture resolution is concentrated
 // on the player's surroundings instead of several kilometres of scenery.
 const key=env.key;
 env.lightOffset=new V(-48,52,-74);
 key.castShadow=!cave;
 key.shadow.mapSize.setScalar(cfg.quality===2?2048:1024);
 Object.assign(key.shadow.camera,{left:-74,right:74,bottom:-74,top:74,near:1,far:245});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00043;key.shadow.normalBias=.045;
 const shadow=new T.ShadowMaterial({opacity:city?.29:.41,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const cover=strip(-9,9,.007,.007,shadow);cover.receiveShadow=true;cover.visible=key.castShadow;
 const ground=[0xe9b58e,0x475139,0x6abacf,0xbb6d3e,0x201c39,0xd4e1ef][id];
 const mineral=tile(assets.stone,[3,2,0,1,1,2][id]);
 const shoulder=city?lit(ground,3):rocky(mineral,13,[0xffd0ac,0x678050,0xc0eaff,0xf6d8b5,0xffffff,0xffffff][id]);
 const guard=lit(city?0x34304a:cave?0x3a6e91:0x777685);
 const rail=lit(0xe4e5e9,57);
 const blocks=[],lamps=[],buildings=[[],[]],trees=[],rocks=[],far=[],spikes=[],marks=[[],[]];
 for(const side of [-1,1]){
  const groundMesh=strip(side*8.98,side*(miami&&side<0?27:52),-.02,-.7,shoulder);
  groundMesh.receiveShadow=true;
  strip(side*9.15,side*9.15,0,miami?.62:.5,guard);
  strip(side*9.15,side*9.52,miami?.62:.5,miami?.62:.5,rail);
  strip(side*9.13,side*9.13,.19,.27,flat(city?(side<0?0x36deff:0xff2e7d):cave?0xa9ffff:0xe5e4d7));
  for(let s=0;s<tr.len;s+=5){
   if(tr.fork(s,8))continue;
   const a=tr.at(s,side*9.33,.4);
   blocks.push([a.p,.19,.82,.22,a.yaw,0x393844]);
   if(s%20===0){
    const b=tr.at(s,side*9.14,.65);
    lamps.push([b.p,.19,.17,.13,b.yaw,0xffb335]);
   }
   const k=tr.curve(s);
   if(s%15===0&&k*side<-.004){
    const b=tr.at(s,side*9.78,1.51);
    marks[side>0?0:1].push([b.p,1.64,1.12,1,b.yaw-side*.55]);
    blocks.push([tr.at(s,side*9.78,.73).p,.129,1.45,.12,0,0x343240]);
   }
   if((miami||city||s%75===0)&&s%25===0&&!cave){
    const pole=tr.at(s,side*10.4,4.2);
    blocks.push([pole.p,.133,8.5,.133,0,0x30303a],[tr.at(s,side*9.04,8.34).p,2.86,.118,.145,pole.yaw,0x36343c]);
    lamps.push([tr.at(s,side*8.21,8.24).p,1.26,.129,.312,pole.yaw,city?0x8feaff:0xffefb5]);
   }
   if(city||miami&&side===1){
    if(s%25===0){
     const h=city?23+random()*28:12+random()*14;
     const b=tr.at(s,side*(27+random()*5),h/2-1);
     buildings[Math.floor(random()*2)].push([b.p,16,h,19+random()*5,b.yaw,[0xffffff,0xbed0f9,0xffb8b2,0xd3cdff][Math.floor(random()*4)]]);
     if(city)buildings[0].push([tr.at(s,side*49,28).p,22,58+random()*52,22,b.yaw,0x998abb]);
    }
   }
   if(miami&&s%15===0){
    const h=10+random()*7;
    trees.push([tr.at(s+random()*4,side*(12.1+random()*4),h*.5-.34).p,h*.625,h,1,0,random()>.5?0x643a36:0x996c56]);
   }
   if(pines){
    for(let j=0;j<4;j++){
     const d=12+random()*34,h=5+random()*(j?16:9);
     trees.push([tr.at(s+random()*5,side*d,h*.5-1.5).p,h*.55,h,1,0,random()>.5?0xc1cccf:0x87938c]);
    }
   }
   if(!miami&&!city){
    const h=cave?7+random()*12:random()*4;
    const loc=tr.at(s,side*(16.5+random()*4),-.65);
    rocks.push([loc.p,3+random()*3.5,h,5,loc.yaw,id===1?0x839279:0xffffff,random()*.2]);
    if(s%15===0&&!cave){
     const v=tr.at(s,side*(44+random()*39),-8);
     const ht=pines?19+random()*34:25+random()*65;
     if(id===3||id===5||side>0)far.push([v.p,24,ht,32,v.yaw,[0xffc7aa,0xeccdbb,0xffefd7,0xfde5db][s/15%4]]);
    }
   }
  }
 }
 const sea=mesh(scene,new T.PlaneGeometry(4400,4400),miami?seaMaterial():lit(ground,4),0,miami?-1.35:-42,0);sea.rotation.x=-PI/2;
 if(cave){
  const ice=[0xffffff,0xd4faff,0x87ceff,0xe4ffff].map(color=>rocky(mineral,27,color,true));
  const wall=Array.from({length:4},()=>group(scene));
  let prev;
  const segments=Math.floor(tr.len/8);
  for(let i=0;i<=segments;i++){
   const s=i*tr.len/segments;
   const row=[];
   for(let j=0;j<=12;j++){
    const a=PI*j/12,r=15+random()*5;
    row.push(tr.at(s,r*Math.cos(a),r*Math.sin(a)-.45).p.toArray());
   }
   if(prev&&i%19!==0&&!tr.fork(s,14)){
    for(let j=0;j<12;j++){
     const k=Math.floor(random()*4);
     skin(wall[k],ice[k],[[prev[j],prev[j+1]],[row[j],row[j+1]]]);
    }
   }
   prev=row;
   if(!tr.fork(s,10))spikes.push([tr.at(s,random()*18-9,15.2).p,random()+.21,-(2+random()*7),1,0,0x8becff]);
  }
  wall.forEach(batch);
 }
 instances(scene,new T.BoxGeometry(),lit(0xffffff),blocks);
 instances(scene,new T.BoxGeometry(),flat(0xffffff),lamps);
 if(miami||city)buildings.forEach((list,k)=>instances(scene,new T.BoxGeometry(),flat(0xffffff,{map:tile(assets.city,(city?2:0)+k,city?4:22)}),list));
 instances(scene,new T.DodecahedronGeometry(1,0),rocky(mineral,14,0xffffff,cave),rocks);
 if(pines)far.forEach(a=>a[5]=id===1?0x859a93:0xffffff);
 instances(scene,id===3?new T.CylinderGeometry(.7,1.23,1.9,11):new T.IcosahedronGeometry(1,1),rocky(mineral,72),far);
 instances(scene,new T.ConeGeometry(1,1,6),rocky(mineral,7,0xffffff,true),spikes);
 if(trees.length){
  const img=assets.trees, rect=miami?[0,.352]:id===1?[.352,.673]:[.675,1];
  const foliage=texture(slice(img,Math.floor(img.width*rect[0]),0,Math.floor(img.width*(rect[1]-rect[0])),img.height));
  const mat=flat(0xffffff,{map:foliage,alphaTest:.49,side:T.DoubleSide});
  mat.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
   vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
   vec3 p=instanceMatrix[3].xyz+right*position.x*instanceMatrix[0].x+vec3(0.,position.y*instanceMatrix[1].y,0.);
   vec4 mvPosition=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mvPosition;
  `);
  const trees3=instances(scene,new T.PlaneGeometry(),mat,trees);
  trees3.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:foliage,alphaTest:.49,side:T.DoubleSide});
 }
 marks.forEach((list,k)=>{
  const mat=labelMat(k?'❯❯':'❮❮','#ffbb1b','#161923',256,160,.82);mat.side=T.DoubleSide;
  instances(scene,new T.PlaneGeometry(),mat,list);
 });
 const grid=texture(canvas2(1024,128,c=>{
  for(let i=0;i<32;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'white':'#1b1b20';c.fillRect(i*32,j*32,32,32)}
 }));
 bridges(scene,tr,env,shadow);
 const start=group(scene),a=tr.at(0);start.position.copy(a.p);start.rotation.set(a.pitch,a.yaw,0,'YXZ');
 mesh(start,new T.PlaneGeometry(18,2.25),flat(0xffffff,{map:grid}),0,.043,0).rotation.x=-PI/2;
 const dark=lit(0x1a1b29),orange=flat(0xff431b);
 for(const side of [-1,1]){
  box(start,dark,side*9.87,4,0,.92,9,1);
  box(start,orange,side*9.87,4,.55,.44,7.8,.12);
 }
 box(start,dark,0,8.3,0,21,2.15,1.1);box(start,orange,0,7.24,.49,20.7,.12,.19);
 mesh(start,new T.PlaneGeometry(9,1.76),labelMat('APEX  67','#fff',null,1024,224,.91,true),0,8.27,.56);
 for(const s of [-1,1])mesh(start,new T.PlaneGeometry(4,1),flat(0xffffff,{map:grid}),s*7,8.26,.57);
 const rampMat=flat(0xffffff,{side:T.DoubleSide,map:texture(canvas2(256,512,c=>{
  c.fillStyle='#1b2233';c.fillRect(0,0,256,512);
  c.strokeStyle='#ffae18';c.lineWidth=28;
  for(let j=-1;j<5;j++){c.beginPath();c.moveTo(0,j*112+120);c.lineTo(128,j*112+46);c.lineTo(256,j*112+120);c.stroke()}
  c.fillStyle='#fff9c1';c.fillRect(3,0,10,512);c.fillRect(243,0,10,512);
 }))});
 for(const r of tr.ramps){
  const rows=[];
  for(let i=0;i<=13;i++)rows.push([-2.36,2.36].map(d=>tr.at(r.s-i,r.d+d,1.99-i*.15).p.toArray()));
  skin(scene,rampMat,rows);
  for(const k of [0,1])skin(scene,dark,rows.map(row=>[row[k],[row[k][0],row[k][1]-2,row[k][2]]]));
 }
}
