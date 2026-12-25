function canvas2(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);return c;
}
function texture(canvas,linear=false){
 const m=new T.CanvasTexture(canvas);m.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;
 m.anisotropy=4;return m;
}
const flat=(color,more)=>new T.MeshBasicMaterial({color,...more});
const lit=(color,shininess=25,specular=0x343434,more)=>new T.MeshPhongMaterial({color,shininess,specular,...more});
function group(parent){const g=new T.Group();parent.add(g);return g}
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m;
}
function box(g,m,x,y,z,w,h,l){return mesh(g,new T.BoxGeometry(w,h,l),m,x,y,z)}
function sphere(g,m,x,y,z,w,h,l){
 const a=mesh(g,new T.SphereGeometry(1,16,10),m,x,y,z);a.scale.set(w,h,l);return a;
}
function tube(g,m,points,r,n=5){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
 return mesh(g,new T.TubeGeometry(path,Math.max(3,points.length*2),r,n,false),m);
}
// Make a smoothly shaded surface from an array of equally sized cross sections.
function skin(g,m,rows){
 const p=[],uv=[],idx=[],w=rows[0].length,h=rows.length;
 rows.forEach((row,i)=>row.forEach((v,j)=>{
  p.push(...v);uv.push(j/(w-1),1-i/(h-1));
  const k=i*w+j;
  if(i&&j)idx.push(k-w-1,k-w,k,k,k-1,k-w-1);
 }));
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();m.side=T.DoubleSide;
 return mesh(g,geo,m);
}
// Combine fixed details so a spoke, a vent or a kerb doesn't need a draw call.
function batch(g){
 const mats=new Map();
 for(const a of [...g.children]){
  if(!a.isMesh)continue;
  a.updateMatrix();
  const geo=a.geometry;
  geo.applyMatrix4(a.matrix);
  if(!mats.has(a.material))mats.set(a.material,{p:[],n:[],u:[],i:[]});
  const b=mats.get(a.material),start=b.p.length/3,att=geo.attributes;
  for(const [name,out] of [['position',b.p],['normal',b.n],['uv',b.u]]){
   for(const v of att[name].array)out.push(v);
  }
  if(geo.index)for(const v of geo.index.array)b.i.push(start+v);
  else for(let j=0;j<att.position.count;j++)b.i.push(start+j);
  g.remove(a);geo.dispose();
 }
 for(const [m,b] of mats){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
  geo.setIndex(b.i);mesh(g,geo,m);
 }
}
function labelMat(text,ink,bg,w=512,h=192,size=.75,italic=false){
 const tex=texture(canvas2(w,h,(x)=>{
  if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}
  x.font=h*size+'px Russo';x.textAlign='center';x.textBaseline='middle';
  x.fillStyle=ink;if(italic)x.transform(1,0,-.17,1,h*.085,0);
  x.fillText(text,w/2,h*.54,w*.91);
 }));
 return flat(0xffffff,{map:tex,alphaTest:.38});
}
function wheel(g,detail,side,m,design,style=0){
 const pivot=group(g);
 const tire=lit(0x16161b,5,0x151515),rub=lit(0x09090d,8),steel=lit(0x7d8187,65),rim=lit([design===2?0xa9a6a2:0x343439,0xcecdd2,0xe89b29,0x111222][style],85,0xbebed0);
 tire.name='Tyre • rubber';rim.name='Forged alloy';steel.name='Steel';
 function disc(mat,r,w,x){
  const a=mesh(pivot,new T.CylinderGeometry(r,r,w,detail?40:20),mat,side*x,0,0);
  a.rotation.z=PI/2;return a;
 }
 function ring(mat,r,t,x){
  mesh(pivot,new T.TorusGeometry(r,t,8,detail?40:20),mat,side*x,0,0).rotation.y=PI/2;
 }
 disc(tire,.36,.25,0);ring(tire,.318,.041,.092);ring(rub,.302,.008,.13);
 disc(rub,.282,.024,.121);ring(rim,.268,.014,.14);disc(steel,.214,.015,.136);
 if(detail){
  ring(steel,.277,.004,.145);
  ring(rub,.32,.003,.134);
  for(let i=0;i<4;i++)ring(rub,.357,.004,.065-i*.05);
  for(let i=0;i<24;i++)disc(rub,.009,.006,.147).position.set(side*.147,.181*Math.sin(i*PI/12),.181*Math.cos(i*PI/12));
  box(pivot,m,side*.149,.012,.162,.026,.188,.071);
 }
 const spokes=[design===2?5:design===3?7:10,5,12,7][style];
 if(style===3)ring(m,.261,.008,.163);
 for(let i=0;i<spokes;i++){
  let a=i*TAU/spokes;
  const bar=box(pivot,rim,side*.165,.146*Math.cos(a),.146*Math.sin(a),.024,.235,spokes===5?.067:.027);
  bar.rotation.x=a+.13;
 }
 disc(rim,.069,.035,.16);disc(steel,.032,.01,.183);
 if(detail)for(let i=0;i<5;i++)disc(steel,.008,.012,.181).position.set(side*.181,.05*Math.cos(i*TAU/5),.05*Math.sin(i*TAU/5));
 batch(pivot);return pivot;
}
function makeCar(parent,design,color,detail,env,kit=detail?cfg.cars[design]:freshBuild()){
 const root=group(parent),body=group(root),fixed=group(body);
 root.name=models[design].name;body.name='Chassis';fixed.name='Body • panels and lamps';
 const paint=env.finish(color,.34),glass=env.finish('#08101e',.365);
 const black=lit(0x111217,28,0x444450),vent=lit(0x050609,4,0x090909),metal=lit(0x666773,90,0xddddff);
 const accent=lit(design===0?0xff6419:design===3?0xb7edff:0x282832);
 const tail=flat(0xff172c),drl=flat(0xf1fcff),dot=flat(0xff8222);
 const number=detail&&design===0?labelMat('67',[2,8,9].includes(kit.paint)?'#ffffff':'#101118',null,320,256,.94,true):null;
 paint.name='Body paint';glass.name='Tinted windows';black.name='Carbon black';metal.name='Polished metal';tail.name='Tail LED';drl.name='Daytime LED';
 if(detail){glass.transparent=true;glass.opacity=.73;glass.depthWrite=false}
 const muscle=design===2,wedge=design===1,ev=design===3;
 let front,back,roof,H,hoods;
 if(design>=4){
  ({front,back,roof,H,hoods}=coachwork(fixed,design,kit,detail,{paint,black,vent,metal,glass,accent,tail,drl,dot}));
 }else{
 front=muscle?-2.41:ev?-2.17:-2.34,back=wedge?2.36:2.24,roof=muscle?1.38:wedge?1.13:ev?1.29:1.245;
 const base=muscle?.84:wedge?.66:.74,lip=muscle?.73:wedge?.43:.52;
 const rows=[
  [front,.77,lip],[front+.08,.90,lip+.06],[front+.26,.974,lip+.1],
  [-1.77,1.005,base-.077],[-1.45,1.035,base-.025],[-1.1,1.01,base],[-.85,.98,base+.005],
  [-.52,.962,base+.01],[.05,.966,base+.02],[.56,.992,base+.055],[.91,1.02,base+.08],
  [1.32,1.068,base+.125],[1.68,1.052,base+.126],[2.01,1.016,base+.112],[back-.055,.98,base+.11],[back,.92,base+.086]
 ];
 hoods=rows.map(([z,w,h])=>{
  const bump=Math.exp(-((Math.abs(z)-1.4)**2)/.26)*(muscle?.038:.13);
  return [[-w,h-.105+bump,z],[-.976*w,h-.045+bump,z],[-.835*w,h+bump,z],[-.63*w,h+.01,z],[-.52*w,h-.015,z],[0,h+.016,z],[.52*w,h-.015,z],[.63*w,h+.01,z],[.835*w,h+bump,z],[.976*w,h-.045+bump,z],[w,h-.105+bump,z]];
 });
 skin(fixed,paint,hoods.slice(0,6));
 skin(fixed,paint,hoods.slice(11));
 skin(fixed,paint,hoods.slice(5,12).map(row=>row.slice(0,3)));
 skin(fixed,paint,hoods.slice(5,12).map(row=>row.slice(8)));
 box(fixed,black,0,.137,0,1.79,.037,4.24);
 for(let s of [-1,1]){
  const edge=hoods.map(r=>r[s<0?0:10]);
  skin(fixed,paint,edge.map(([x,y,z])=>[[x,y,z],[x*1.004,y-.088,z],[x*.96,.34,z],[x*.99,.178,z],[x*.83,.13,z]]));
  const dz=muscle?.32:wedge?-.18:0;
  const cabins=[
   [-1.13+dz,.83,base+.02],[-.91+dz,.834,base+.157],[-.32+dz,.737,roof-.072],
   [-.19+dz,.705,roof-.022],[.11+dz,.7,roof],[.61+dz,.708,roof-.009],[.81+dz,.733,roof-.049],
   [1.26+dz,.785,base+.28],[1.71+dz,.847,base+.132]
  ];
  const cabin=cabins.map(([z,w,h])=>[[s*.906,base-.024+(z+1)*.053,z],[s*w,h-.054,z],[s*w*.86,h-.008,z],[0,h+.017,z]]);
  skin(fixed,glass,cabin);
  skin(fixed,ev?glass:black,cabin.slice(3,7).map(r=>r.slice(1).map(([x,y,z])=>[x,y+.01,z])));
  tube(fixed,paint,cabin.slice(0,8).map(r=>r[1]),.033);
  tube(fixed,black,cabin.map(r=>r[0]),.022);
  tube(fixed,black,[cabin[5][0],cabin[5][1]],.034);
  skin(fixed,paint,cabin.slice(5).map((r,i)=>[[s*(.93+i*.015),r[0][1]-.016,r[0][2]],[r[1][0]*1.012,r[1][1]+.016,r[1][2]]]));
  box(fixed,black,s*.983,.143,0,.115,.115,2.1);
  box(fixed,accent,s*1.022,.195,0,.046,.048,1.97);
  if(muscle){
   for(let j=0;j<3;j++)box(fixed,black,s*1.002,.579,-.913+j*.085,.027,.207,.04).rotation.x=.32;
   for(let j=0;j<2;j++)box(fixed,black,s*1.009,.279+j*.06,0,.033,.036,2);
  }else if(!ev){
   skin(fixed,vent,[[[s*1.019,base-.09,wedge?.17:.52],[s*1.033,base-.018,.96]],[[s*1.006,.25,.71],[s*1.038,.29,1.01]]]);
   for(let i=0;i<5;i++)box(fixed,black,s*1.036,.334+i*.056,.85,.014,.017,.19);
  }
  for(const z of [-1.43,1.42]){
   const arc=Array.from({length:19},(_,i)=>{
    const a=PI*i/18;
    return [s*1.039,.34+.415*Math.sin(a),z+.436*Math.cos(a)];
   });
   tube(fixed,paint,arc,.032);
   const well=mesh(fixed,new T.CylinderGeometry(.405,.405,.074,32),vent,s*1.012,.36,z);
   well.rotation.z=PI/2;
  }
  if(number){
   const n=mesh(fixed,new T.PlaneGeometry(.574,.378),number,s*.991,.479,-.18);
   n.rotation.y=s*PI/2;
  }
  if(detail){
   tube(fixed,black,[[s*.99,base,-.83],[s*.981,.44,-.89],[s*1.004,.225,-.76],[s*1.005,.228,.491],[s*1.016,.53,.643],[s*1.002,base+.053,.58]],.006);
   box(fixed,metal,s*.991,base-.059,.375,.026,.025,.166);
   if(!ev&&!muscle)for(let j=0;j<4;j++)box(fixed,black,s*.826,.846-j*.014,-1.49-j*.066,.147,.014,.034).rotation.x=.18;
   sphere(fixed,metal,s*1.114,base+.163,-.594+dz,.113,.048,.03);
  }
  tube(fixed,black,[[s*.87,base+.086,-.72+dz],[s*1.108,base+.15,-.653+dz]],.033);
  sphere(fixed,design===0?accent:paint,s*1.113,base+.164,-.674+dz,.147,.072,.089);
 }
 // Nose, splitter, grille and front optical elements.
 const face=[[-.95,.19],[-.89,.075],[-.76,-.003],[-.5,-.043],[0,-.071],[.5,-.043],[.76,-.003],[.89,.075],[.95,.19]];
 skin(fixed,paint,face.map(([x,z])=>[[x*.98,.122,front+z],[x*1.01,.22,front+z+.025],[x,.439,front+z+.009],[x,lip-.024,front+z-.014],[x*.98,lip+.022,front+z+.029],[x*.96,lip+.043,front+z+.142]]));
 skin(fixed,black,face.map(([x,z])=>[[x*1.061,.079,front+z-.129],[x*1.061,.125,front+z-.129],[x*1.01,.145,front+z+.16]]));
 skin(fixed,vent,[[[-.425,ev?.308:lip-.069,front-.073],[0,ev?.306:lip-.064,front-.094],[.425,ev?.308:lip-.069,front-.073]],[[-.55,.144,front-.058],[0,.14,front-.103],[.55,.144,front-.058]]]);
 if(ev)tube(fixed,drl,[[-.865,lip+.024,front+.009],[0,lip+.031,front-.117],[.865,lip+.024,front+.009]],.014);
 if(detail)for(let i=0;i<6;i++)box(fixed,black,0,.17+i*.041,front-.105,.98-i*.042,.008,.018);
 for(const s of [-1,1]){
  skin(fixed,vent,[[[s*.53,lip-.082,front-.066],[s*.794,lip-.095,front-.011],[s*.898,lip-.112,front+.055]],[[s*.641,.182,front-.032],[s*.815,.185,front-.022],[s*.887,.2,front+.045]]]);
  if(muscle){
   box(fixed,vent,s*.677,lip-.088,front-.026,.452,.212,.12).rotation.y=-s*.18;
   for(let j=0;j<2;j++){
    const x=s*(.578+j*.19);
    mesh(fixed,new T.TorusGeometry(.074,.011,7,24),drl,x,lip-.09,front-.107+j*.035);
    sphere(fixed,glass,x,lip-.09,front-.099+j*.035,.059,.059,.023);
   }
   if(!kit.livery)skin(fixed,black,hoods.slice(0,6).map(row=>[.035,.311].map(x=>[x*s,lerp(row[5][1],row[6][1],x/.52)+.004,row[5][2]])));
  }else if(wedge){
   skin(fixed,black,[[[s*.478,lip+.053,front-.041],[s*.89,lip+.06,front+.035]],[[s*.879,lip+.162,front+.344],[s*.947,lip+.132,front+.198]]]);
   for(let j=0;j<3;j++)tube(fixed,drl,[[s*(.53+j*.097),lip+.062,front-.052+j*.019],[s*(.836+j*.04),lip+.136,front+.19]],.012);
  }else{
  const lights=[[[.437,.039,-.055],[.724,.05,-.015],[.838,.057,.003]],[[.544,.073,.02],[.766,.102,.056],[.9,.105,.093]],[[.662,.124,.184],[.86,.145,.222],[.948,.142,.237]]];
  const shell=lights.map(row=>row.map(([x,y,z])=>[x*s,lip+y,front+z]));
  skin(fixed,black,shell);
  for(let i=0;i<2;i++)tube(fixed,drl,shell[i].map(([x,y,z])=>[x,y+.009,z-.01]),.012);
  tube(fixed,drl,[shell[0][2],shell[1][2],shell[2][2]],.012);
  }
  if(detail)for(let i=0;i<5;i++)box(fixed,black,s*.724,.215+i*.038,front-.041,.2+i*.013,.008,.018).rotation.y=-s*.202;
  if(!ev&&!muscle&&detail)for(let i=0;i<4;i++)box(fixed,vent,s*.377,lip+.135+i*.013,front+.401+i*.046,.179,.008,.022).rotation.x=-.215;
 }
 // Rear fascia, separate light guides, diffuser and exhausts.
 H=base+.11;
 skin(fixed,paint,face.map(([x,z])=>[[x*.96,.155,back-z-.081],[x*1.028,.324,back-z-.064],[x*1.041,.46,back-z-.023],[x*1.033,H-.231,back-z-.024],[x*1.016,H-.042,back-z-.06],[x,H-.005,back-z-.083]]));
 box(fixed,black,0,H-.136,back+.02,1.852,.195,.065);
 box(fixed,vent,0,.282,back+.022,1.804,.202,.085);
 for(let s of [-1,1]){
  tube(fixed,black,[[s*.919,.381,back-.007],[s*.853,.373,back+.052],[s*.517,.365,back+.072],[s*.315,.298,back+.089]],.026);
  tube(fixed,accent,[[s*.952,.188,back-.058],[s*.88,.153,back+.081],[s*.503,.144,back+.127]],.013);
 }
 box(fixed,black,0,.163,back+.036,1.938,.091,.18);
 for(let i=-4;i<=4;i++)box(fixed,black,i*.158,.133,back+.106,.023,.132,.24);
 for(const s of [-1,1]){
  if(muscle){
   for(let j=0;j<3;j++)box(fixed,tail,s*(.42+.18*j),H-.133,back+.061,.105,.134,.034).rotation.z=-.2;
  }else{
   const start=ev?0:wedge?.32:.235;
   for(let i=0;i<(ev?1:2);i++)tube(fixed,tail,[[s*start,H-.129-i*.049,back+.064],[s*.582,H-.113-i*.049,back+.066],[s*.884,H-.09-i*.049,back+.055],[s*.958,H-.105-i*.049,back-.014],[s*1.011,H-.115-i*.049,back-.195]],ev?.024:.014);
  }
  box(fixed,tail,s*.833,.403,back+.014,.163,.028,.017);
  if(!ev)for(let j=0;j<2;j++){
   const x=s*((wedge?.18:.65)+j*.16);
   mesh(fixed,new T.CylinderGeometry(.079,.081,.19,20),metal,x,.245,back+.083).rotation.x=PI/2;
   mesh(fixed,new T.CircleGeometry(.066,20),vent,x,.245,back+.181);
  }
  if(!kit.wing&&!ev&&!muscle){
   box(fixed,black,s*.594,H+.16,back-.211,.037,.334,.125).rotation.x=.38;
   box(fixed,black,s*1.042,H+.313,back-.15,.025,.14,.319);
  }
  if(detail){
   for(let j=0;j<10;j++)box(fixed,black,s*(.31+j*.06),.312,back+.071,.012,.098,.025).rotation.z=.34;
   box(fixed,dot,s*.98,.421,front+.263,.026,.03,.088);
  }
 }
 if(!kit.wing){
  if(!ev&&!muscle)box(fixed,black,0,H+.315,back-.153,2.1,.051,.247).rotation.x=-.088;
  else box(fixed,black,0,H+.021,back-.022,1.906,.051,.159);
 }
 box(fixed,tail,0,H-.015,back+.005,.409,.022,.036);
 if(detail){
  box(fixed,black,0,.436,back+.026,.508,.164,.062);
  mesh(fixed,new T.PlaneGeometry(.47,.136),labelMat('APEX 67','#fafbfd','#11131a',384,120,.72,true),0,.439,back+.064);
  mesh(fixed,new T.PlaneGeometry(.352,.066),labelMat(models[design].name.toUpperCase(),'#d7e1ee',null,512,96,.86),0,H-.14,back+.069);
 }
 }
 batch(fixed);
 let cabin=null;
 if(detail){
  cabin=cockpit(body,design);
  if(design>=4){cabin.shell.position.y=design===4?.287:.33;cabin.shell.scale.y=design===4?1.088:1.28}
  else cabin.shell.scale.y=roof/1.245;cabin.shell.position.z=muscle?.29:wedge?-.17:0;
 }
 if(detail||kit.wing||kit.bumper||kit.skirt||kit.livery||kit.diffuser)bodyKit(body,kit,{front,back,H,hoods,paint,black,metal,accent});
 const wheels=[];
 for(const s of [-1,1])for(const z of [-1.43,1.42]){
  const w=wheel(root,detail,s,accent,design,kit.rims);w.name='Wheel '+(z<0?'front ':'rear ')+(s<0?'L':'R');w.position.set(.935*s,.362,z);w.rotation.order='YXZ';wheels.push(w);
 }
 const flames=[];
 const exhaust=texture(canvas2(64,128,c=>{
  for(let i=0;i<128;i++){
   const y=i/128,k=1-y;
   const beam=c.createLinearGradient(0,0,64,0);
   beam.addColorStop(0,'#0060ff00');beam.addColorStop(.24,'#009bff6c');beam.addColorStop(.48,'#ecfffffa');beam.addColorStop(.75,'#008aff75');beam.addColorStop(1,'#0648ff00');
   c.fillStyle=beam;c.globalAlpha=k**.82;c.save();c.translate(32,0);c.scale(1.05-.83*y,1);c.fillRect(-32,i,64,1);c.restore();
  }
 }));
 const jet=flat(0xffffff,{map:exhaust,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false});
 for(const s of [-1,1]){
  const f=group(body);f.position.set(s*(wedge?.24:.722),.249,back+.17);
  for(const a of [-.08,.08]){
   for(const rot of [0,PI/2]){
    mesh(f,new T.PlaneGeometry(.31,1.52),jet,a,0,.76).rotation.set(-PI/2,0,rot,'ZXY');
   }
   sphere(f,flat(0xc5fcff),a,0,.008,.065,.065,.035);
  }
  flames.push(f);f.visible=false;
 }
 const shieldMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying float f; void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying float f; void main(){gl_FragColor=vec4(.49,.29,1.,.048+.74*pow(f,2.7));}'
 });
 const shield=mesh(root,new T.SphereGeometry(1,48,22),shieldMat,0,.63,0);
 shield.scale.set(1.37,1.1,2.67);if(design>=4){shield.position.y=1;shield.scale.set(1.48,1.58,3.04)}shield.visible=false;
 const shadow=mesh(root,new T.PlaneGeometry(3.92,6.56),flat(0x000000,{map:env.shade,transparent:true,depthWrite:false}));
 shadow.rotation.x=-PI/2;shadow.position.y=.044;
 const pivot=named(root,'Aerial pivot'),assembly=named(pivot,'Suspension');
 pivot.position.y=.56;assembly.position.y=-.56;assembly.add(body,...wheels);
 return {root,body,wheels,tail,flames,shadow,shield,cabin,pivot};
}
function bodyKit(body,k,{front,back,H,hoods,paint,black,metal,accent}){
 const g=named(body,'Aero • body kit'),ink=lit([2,8,9].includes(k.paint)?0xe8ecf1:0x090b14);
 const carbon=lit(0x31343b,65,0x666671,{map:textile('carbon')});
 const w=k.wing,b=k.bumper;
 if(w===2){
  skin(g,paint,[-1,-.82,0,.82,1].map(x=>[[x,H-.04,back-.159],[x,H+.061,back],[x,H+.142,back+.063],[x,H+.103,back+.108]]));
  box(g,carbon,0,H+.137,back+.08,2.06,.034,.077);
 }
 if(w>=3){
  const y=H+(w===4?.57:.417);
  for(let s of [-1,1]){
   for(let j=0;j<2;j++)tube(g,metal,[[s*.612,H-.02,back-.38+j*.25],[s*.52,y-.036,back+.084-j*.14]],.025);
   box(g,carbon,s*1.12,y-.04,back,.034,w===4?.343:.2,.47).rotation.x=-.17;
   box(g,accent,s*1.141,y-.04,back,.015,.033,.458).rotation.x=.16;
  }
  for(let j=0;j<w-2;j++){
   const Y=y-j*.155,z=back-j*.078;
   skin(g,carbon,[-1.126,-.821,0,.821,1.126].map(x=>[[x,Y-.03,z-.19],[x,Y+.024,z],[x,Y+.049,z+.213],[x,Y+.012,z+.21],[x,Y-.03,z-.19]]));
   box(g,accent,0,Y+.041,z+.205,2.24,.018,.022);
  }
 }
 if(b){
  const tip=front-.19-.065*b;
  for(let s of [-1,1]){
   skin(g,carbon,[[[0,.108,tip],[s*.79,.105,tip+.03],[s*1.12,.117,front-.056]],[[0,.121,front+.18],[s*.84,.132,front+.178],[s*1.073,.115,front+.429]]]);
   tube(g,b===2?paint:accent,[[0,.11,tip],[s*.78,.107,tip+.03],[s*1.12,.116,front-.056],[s*1.076,.125,front+.371]],.019);
   tube(g,metal,[[s*.523,.129,tip+.025],[s*.51,.365,front-.055]],.012);
   if(b>=2){
    box(g,paint,s*.969,.29,front+.043,.117,.346,.229).rotation.y=-s*.39;
    for(let j=0;j<b;j++)box(g,carbon,s*1.024,.15+.084*j,front+.086,.228,.027,.369).rotation.x=.31;
   }
  }
  if(b===3)tube(g,metal,[[-.842,.159,front-.21],[-.65,.422,front-.159],[0,.44,front-.15],[.65,.422,front-.159],[.842,.159,front-.21]],.033);
 }
 for(const s of [-1,1]){
  if(k.skirt===3){
   for(let j=0;j<2;j++)tube(g,j?metal:carbon,[[s*.973,.195,-.992],[s*1.118,.137+j*.079,-.85],[s*1.118,.137+j*.079,.806],[s*.979,.19,.982]],.032);
   for(let j=0;j<7;j++)box(g,accent,s*1.118,.179,-.842+j*.274,.04,.109,.038).rotation.x=.56;
  }else if(k.skirt){
   box(g,carbon,s*1.044,.102,0,.214,.074,2.102);
   box(g,accent,s*1.153,.108,0,.019,.027,2.12);
   if(k.skirt===2)for(let j=0;j<4;j++)box(g,paint,s*1.077,.203,.282+.174*j,.063,.234,.118).rotation.x=.52;
  }
  if(k.livery){
   const m=k.livery===3?accent:ink;
   for(const rows of [hoods.slice(0,6),hoods.slice(11)])if(rows.length)skin(g,m,rows.map(row=>[.05,.203].map(x=>[s*x,lerp(row[5][1],row[6][1],x/.52)+.008,row[5][2]])));
   if(hoods.length===6)box(g,m,s*1.011,.888,1.307,.014,.066,2.1);
   if(k.livery>=2)for(let j=0;j<4;j++){
    const z=.173+j*.126;
    box(g,j===0?accent:m,s*1.018,.474,z,.016,.409,.064).rotation.x=.46;
   }
  }
 }
 if(k.diffuser){
  const count=3+k.diffuser;
  for(let i=-count;i<=count;i++)box(g,carbon,.956*i/count,.146,back+.134,.034,.166,.49).rotation.x=-.164;
  box(g,k.diffuser>1?accent:metal,0,.09,back+.36,2.05,.035,.038);
  if(k.diffuser===3)for(let s of [-1,1])box(g,paint,s*1.018,.243,back+.069,.069,.364,.514).rotation.x=-.44;
 }
 batch(g);
}
