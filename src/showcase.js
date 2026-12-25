// A real, orbitable car and its mirrored assembly on a wet photographic stage.
const views=[.83,1.52,2.38];
let autoplay=true;
function shot(i){
 if(!render?.hero)return;
 const h=render.hero;
 h.index=mod(i,3);h.target=h.angle+mod(views[h.index]-h.angle+PI,TAU)-PI;
 h.time=0;h.zoom=0;
 chooseActive($('angles').children,h.index);
}
function createShowcase(g){
 g.clear();
 const scene=g.scene=new T.Scene(),env=g.env=new Environment(scene,cfg.level);
 env.sky.visible=false;scene.fog=null;
 const car=makeCar(scene,cfg.car,carPaint(cfg.car),true,env);
 car.wheels[0].rotation.y=car.wheels[2].rotation.y=.26;
 g.models=[car];car.shadow.scale.set(1.09,1.04,1);
 const copy=car.pivot.clone(true),reflection=group(scene);
 reflection.scale.y=-1;reflection.add(copy);
 const art=assets.tracks,w=art.width/2,h=art.height/3;
 const tex=texture(slice(art,cfg.level%2*w+2,Math.floor(cfg.level/2)*h+2,w-4,h-4));
 const uniforms={art:{value:tex},screen:{value:new T.Vector2()}};
 const stage=`
  uniform sampler2D art;uniform vec2 screen;
  vec3 style(vec2 p){
   float y=1.-p.y;
   float t=smoothstep(.415,.56,y);
   vec2 tc=vec2(p.x,1.-y*1.41);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
   vec2 q=vec2(p.x,clamp(.325+(y-.49)*1.13+grain*.042+.005*sin(673.*y),.1,.99));
   vec3 wet=texture2D(art,q).rgb*vec3(.236,.265,.308)+vec3(.013,.016,.024)+.014*grain;
   vec3 backdrop=texture2D(art,tc).rgb;
   vec3 c=mix(backdrop*.83,wet,t);
   return c*(1.-smoothstep(.6,.9,y)*.93);
  }`;
 const bg=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:stage+`void main(){gl_FragColor=vec4(style(gl_FragCoord.xy/screen),1.);
 #include <colorspace_fragment>
 }`}));
 bg.frustumCulled=false;bg.renderOrder=-50;
 const ground=mesh(scene,new T.PlaneGeometry(200,200),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
 vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:stage+`void main(){vec2 p=gl_FragCoord.xy/screen;gl_FragColor=vec4(style(p),.52+.45*(1.-smoothstep(.18,.48,p.y)));
 #include <colorspace_fragment>
 }`}));
 ground.rotation.x=-PI/2;ground.renderOrder=-2;
 const rim=new T.DirectionalLight([0xff773f,0xffdfa6,0x68baff,0xffb957,0xe523ff,0x80eaff][cfg.level],2.65);
 rim.position.set(-6,2,6);scene.add(rim);
 env.key.intensity=cfg.level===4?1.4:1.75;
 g.hero={track:cfg.level,car:cfg.car,angle:views[0],target:views[0],index:0,time:0,zoom:0,mag:0,reflection,uniforms,drag:false};
 g.resize();shot(0);moveShowcase(g,0);
}
function moveShowcase(g,dt){
 const h=g.hero,cam=g.camera,tall=h.car>=4;
 if(autoplay&&!h.drag&&$('overlay').hidden){
  h.time+=dt;
  if(h.time>9)shot(h.index+1);
 }
 h.angle=damp(h.angle,h.target,2.1,dt);
 h.mag=damp(h.mag,h.zoom,6,dt);
 const wave=Math.sin(h.time*PI/9)**2;
 const a=h.angle+wave*.116;
 g.models[0].root.rotation.y=h.reflection.rotation.y=-a;
 const aspect=cam.aspect,vertical=aspect<1;
 cam.fov=32;cam.updateProjectionMatrix();
 const z=Math.max(6.9,(tall?18.4:15.9)/aspect)*(1-h.mag-.045*wave);
 const center=vertical?.06:.162;
 const x=z*aspect*.5735*center;
 const y=(tall?1.96:1.21)+.53*wave;
 cam.position.set(x,y,-z);cam.lookAt(x,(tall?.95:.63)-z*(vertical?.15:.045),0);
 g.gpu.getDrawingBufferSize(h.uniforms.screen.value);
 g.gpu.render(g.scene,cam);
}
function mountShowcase(){
 [...$('angles').children].forEach((b,j)=>b.onclick=()=>shot(j));
 $('autoView').onclick=()=>{
  autoplay=!autoplay;$('autoView').title=autoplay?'Остановить камеру':'Включить камеру';
  $('autoView').innerHTML=autoplay?icon('pause'):'▶';
 };
 const pad=$('turntable');
 pad.onpointerdown=e=>{
  const h=render?.hero;if(!h)return;
  pad.setPointerCapture(e.pointerId);h.drag=true;h.origin=e.clientX;h.start=h.angle;
 };
 pad.onpointermove=e=>{
  const h=render?.hero;if(!h?.drag)return;
  h.target=h.angle=h.start+(e.clientX-h.origin)*.009;
 };
 pad.onlostpointercapture=()=>{const h=render?.hero;if(h){h.drag=false;h.target=h.angle+.116*Math.sin(h.time*PI/9)**2;h.time=0}};
 pad.ondblclick=()=>shot((render?.hero?.index||0)+1);
 pad.onwheel=e=>{const h=render?.hero;if(h)h.zoom=clamp(h.zoom-e.deltaY*.0006,-.13,.24)};
}
