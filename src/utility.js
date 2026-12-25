// The long-wheelbase models use their own body panels with the common
// suspension, cabin, aero mounts and wheel sets.
function coachwork(g,id,kit,detail,m){
 const {paint,glass,black,vent,metal,accent,tail,drl,dot}=m;
 const van=id===5,front=van?-2.41:-2.53,back=van?2.54:2.48,top=van?2.08:1.75,waist=van?1.01:1.11;
 const cap=van?back-.045:.63,hood=van?-1.77:-1.06,base=van?.91:1.064;
 const B=(...a)=>box(g,...a),TUBE=(mat,pts,r)=>tube(g,mat,pts,r,7);
 const dark=lit(0x252731,34),silver=lit(0xb7bdc5,62),trim=van?silver:accent;
 const sections=[[front,.902,base-.126],[front+.065,.96,base-.058],[front+.17,.994,base-.018],[front+.31,1,base],[hood-.1,1,base+.008],[hood,.99,base+.02]];
 const row=([z,w,y])=>[-1,-.98,-.9,-.74,-.55,0,.55,.74,.9,.98,1].map(x=>[x*w,y-(Math.abs(x)>.95?.058:Math.abs(x)>.65?.022:0),z]);
 const hoods=sections.map(row);skin(g,paint,hoods);
 B(black,0,.24,0,1.88,.18,4.7);
 B(paint,0,.59,(front+back)*.5,1.955,.655,back-front-.075);
 B(vent,0,.56,front-.01,1.88,.55,.072);
 const lip=base-.12;
 B(paint,0,lip-.021,front-.019,1.92,.109,.081);
 B(black,0,lip+.022,front+.009,1.84,.045,.04);
 B(black,0,.225,front-.05,2,.186,.157);
 B(trim,0,.18,front-.135,1.46,.036,.034);
 B(metal,0,.252,front-.127,.816,.09,.028);
 for(let j=0;j<5;j++)B(dark,0,.391+.068*j,front-.058,1.074,.039,.037);
 for(let j=-7;j<=7;j++)B(black,j*.069,.514,front-.067,.019,.283,.026);
 B(trim,0,.59,front-.093,.303,.104,.033);
 if(detail)mesh(g,new T.PlaneGeometry(.26,.074),labelMat('APEX','#141621','#eeeef5'),0,.59,front-.114).rotation.y=PI;
 const roofFront=hood+(van?.52:.55);
 const roofRows=[[hood,.953,base+.015],[roofFront-.109,.883,top-.106],[roofFront,.88,top-.03],[roofFront+.145,.88,top],[cap-.17,.887,top],[cap-.027,.912,top-.054],[cap,.944,top-.13]];
 const roof=roofRows.map(([z,w,y])=>[[-w,y-.06,z],[-w+.067,y-.013,z],[0,y,z],[w-.067,y-.013,z],[w,y-.06,z]]);
 skin(g,glass,roof.slice(0,3));skin(g,van?silver:paint,roof.slice(2));
 skin(g,glass,[roof[6],[[-.948,waist,cap+.034],[-.89,waist,cap+.034],[0,waist,cap+.034],[.89,waist,cap+.034],[.948,waist,cap+.034]]]);
 B(black,0,waist-.027,cap+.039,1.94,.075,.05);
 if(van){
  B(paint,0,.81,back-.045,1.934,.434,.119);
  B(dark,0,1.183,back+.023,1.65,.042,.044);
  B(black,0,1.459,back+.007,.042,1.07,.041);
  B(tail,0,top-.069,back-.024,.64,.041,.046);
  for(let i=0;i<3;i++){
   B(dark,0,.297,back+.134+i*.045,.99,.055,.041);
   B(silver,0,top+.057,-.59+i*1.215,1.61,.043,.074);
  }
  for(const z of [.61,1.55])for(const x of [-.54,0,.54]){
   B(black,x,1.079,z,.46,.74,.175);B(dark,x,1.51,z,.314,.215,.177);
  }
 }else{
  B(dark,0,.871,1.566,1.87,.119,1.842);
  if(kit.wing>=2)for(const s of [-1,1])B(black,s*.61,1.026,back-.276,.105,.191,.455);
  for(let j=-7;j<=7;j++)B(black,j*.116,.934,1.554,.045,.028,1.77);
  B(paint,0,.852,back-.048,1.964,.503,.133);
  B(black,0,1.107,back-.04,2,.046,.16);
  B(tail,0,top-.09,cap-.015,.57,.038,.045);
  TUBE(black,[[-.82,1.079,.935],[-.8,1.62,.789],[-.61,1.718,.78],[.61,1.718,.78],[.8,1.62,.789],[.82,1.079,.935]],.046);
  for(let j=0;j<5;j++)B(j%2?drl:dot,(j-2)*.196,1.782,.756,.117,.071,.088);
 }
 for(const s of [-1,1]){
  const X=(x,y,z)=>[x*s,y,z];
  const panel=(m,x,y,z,w,h,d)=>B(m,s*x,y,z,w,h,d);
  panel(paint,.954,.727,(back+hood)/2,.097,waist-.333,back-hood);
  panel(paint,.944,.723,(front+hood)/2,.1,base-.495,hood-front);
  panel(black,.994,.231,0,.068,.142,2.1);
  panel(trim,1.03,.219,0,.018,.034,1.91);
  for(let j=0;j<2;j++)panel(j?drl:metal,.753,lip-.143-j*.077,front-.065,.361,.042,.026);
  panel(drl,.924,lip-.18,front-.071,.036,.19,.028);
  panel(dot,.987,lip-.104,front+.129,.021,.063,.149);
  panel(drl,.749,.301,front-.123,.184,.042,.03);
  for(const z of [-1.43,1.42]){
   const arc=Array.from({length:25},(_,j)=>X(1.021,.312+.524*Math.sin(j*PI/24),z+.526*Math.cos(j*PI/24)));
   TUBE(black,arc,.074);
   TUBE(dark,arc.map(([x,y,z])=>[x*1.063,y,z]),.021);
   const disk=mesh(g,new T.CylinderGeometry(.458,.458,.052,36),vent,s*1.019,.379,z);
   disk.rotation.z=PI/2;
   for(let j=1;j<12;j+=2){const [x,y,d]=arc[j*2];sphere(g,metal,x*1.079,y,d,.012,.014,.014)}
  }
  const sill=X(.989,waist,hood),a=X(.881,top-.095,roofFront),b=X(.911,top-.097,cap-.062),end=X(.981,waist,cap);
  skin(g,glass,[[sill,a],[end,b]]);
  TUBE(paint,[X(.955,base-.04,hood),a,X(.887,top-.06,roofFront+.21)],.052);
  TUBE(black,[sill,end],.038);
  TUBE(van?silver:paint,[a,b],.043);
  TUBE(paint,[b,end],.074);
  const mid=van?[.02,1.294]:[.24];
  for(const z of mid)TUBE(black,[X(.994,waist,z),X(.895,top-.077,z)],.048);
  for(const z of [hood+.18,...mid]){
   panel(dark,1.006,(waist+.362)/2,z,.013,waist-.362,.014);
  }
  for(const z of van?[-.187,.284]:[.063])panel(metal,1.016,waist-.116,z,.047,.049,.189);
  const d=hood+.4;
  TUBE(black,[X(.967,waist,d),X(1.139,waist+.113,d-.052)],.034);
  panel(black,1.149,waist+.145,d,.194,.152,.106);
  panel(paint,1.155,waist+.189,d-.042,.191,.093,.069);
  panel(metal,1.148,waist+.142,d+.054,.166,.117,.015);
  if(van){
   panel(black,.707,top+.022,.651,.044,.058,3.126);
   panel(dark,1.012,.858,1.401,.025,.038,1.773);
   panel(black,.868,1.454,back+.022,.166,.84,.065);
   panel(tail,.873,1.455,back+.063,.073,.761,.031);
   panel(drl,.87,1.24,back+.084,.091,.073,.015);
  }else{
   panel(black,.95,1.117,1.54,.134,.069,1.75);
   panel(black,.925,1.012,1.52,.04,.172,1.691);
   TUBE(metal,[X(.8,1.103,.88),X(.8,1.515,.956),X(.81,1.117,1.68)],.033);
   for(let j=0;j<3;j++)panel(dark,1.01,.933,-1.288+j*.106,.025,.127,.046).rotation.x=.32;
  }
  panel(black,.827,.791,back+.031,.201,.451,.08);
  for(let j=0;j<4;j++)panel(j===2?drl:tail,.827,.929-j*.09,back+.081,.153,.058,.018);
  panel(dot,.934,.36,back+.079,.08,.04,.024);
  for(const j of [0,1]){
   const x=s*(.642+j*.16);
   mesh(g,new T.CylinderGeometry(.075,.075,.162,22),metal,x,.245,back+.091).rotation.x=PI/2;
   mesh(g,new T.CircleGeometry(.058,22),vent,x,.245,back+.177);
  }
 }
 B(black,0,.333,back+.037,2.05,.118,.181);
 B(vent,0,.851,back+.03,.347,.067,.042);
 B(black,0,.157,back+.021,1.929,.067,.159);
 B(black,0,.486,back+.045,.586,.196,.073);
 if(detail){
  mesh(g,new T.PlaneGeometry(.484,.14),labelMat('APEX 67','#fefefe','#0c101b',384,120,.72,true),0,.49,back+.089);
  mesh(g,new T.PlaneGeometry(.93,.105),labelMat(van?'M E T R O    R':'T I T A N    X R','#edf0fa',null,640,80,.92),0,.708,back+.05);
 }
 if(!kit.wing&&van)B(black,0,top-.012,back+.022,1.906,.047,.246);
 const H=van?top-.046:1.123;
 return {front,back,H,hoods,roof:1.245};
}
