// On Windows the optional launcher supplies machine-wide utilisation.
// Plain HTML shows measured *frame* costs only, never invented OS readings.
const meter={
 last:0,ticks:0,cpu:0,gpu:0,samples:0,queries:[],on:cfg.meter!==false,stats:null,
 init(){
  $('meter').hidden=!this.on;this.show('—','—','—',false);
  if(!['#monitor','#host'].includes(location.hash))return;
  const port=location.hash==='#host'?6767:6768;
  const socket=this.socket=new WebSocket('ws://127.0.0.1:'+port+'/stats');
  socket.onmessage=({data})=>{
   let values;
   try{values=JSON.parse(data)}catch{return}
   if(!Array.isArray(values)||values.length!==2||!values.every(v=>v===null||Number.isInteger(v)&&v>=0&&v<=100))return;
   this.stats={cpu:values[0],gpu:values[1],time:performance.now()};
  };
  socket.onclose=()=>this.stats=null;
 },
 toggle(){cfg.meter=this.on=!this.on;save();$('meter').hidden=!this.on;this.last=0;this.ticks=this.cpu=this.gpu=this.samples=0},
 begin(now){
  if(!this.on)return;
  this.start=performance.now();this.now=now;
  if(!this.last||now-this.last>2500){this.first=true;this.last=now;this.ticks=this.cpu=this.gpu=this.samples=0}
  if(!render||this.stats?.gpu!=null&&now-this.stats.time<4000)return;
  const gl=render.gpu.getContext();
  if(this.gl!==gl){this.gl=gl;this.ext=gl.createQuery&&gl.getExtension('EXT_disjoint_timer_query_webgl2')}
  const ext=this.ext;if(!ext)return;
  if(this.queries.length&&gl.getParameter(ext.GPU_DISJOINT_EXT)){
   this.queries.forEach(q=>gl.deleteQuery(q));this.queries=[];this.gpu=this.samples=0;
  }
  while(this.queries.length&&gl.getQueryParameter(this.queries[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=this.queries.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6;
   if(ms>0&&ms<2000){this.gpu+=ms;this.samples++}gl.deleteQuery(q);
  }
  if(this.ticks%4===0&&this.queries.length<5){
   this.current=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,this.current);
  }
 },
 end(){
  if(!this.on)return;
  if(this.current){this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.queries.push(this.current);this.current=null}
  this.cpu+=performance.now()-this.start;this.ticks++;
  const delta=this.now-this.last;
  if(delta<650)return;
  const stats=this.stats?.cpu!=null&&this.now-this.stats.time<4000?this.stats:null;
  const cost=v=>Math.min(100,Math.round(v*this.ticks*100/delta));
  const pct=v=>v==null?'—':v+'%';
  this.show(Math.round(1000*Math.max(1,this.ticks-(this.first?1:0))/delta),pct(stats?.cpu??cost(this.cpu/this.ticks)),
   pct(stats?.gpu??(this.samples?cost(this.gpu/this.samples):null)),!!stats,stats?.gpu==null);
  this.first=false;this.last=this.now;this.ticks=this.cpu=this.gpu=this.samples=0;
 },
 show(f,c,g,os,noGraphics){
  $('meter').innerHTML='<b>'+f+'</b> FPS <i></i> CPU <strong>'+c+'</strong> <i></i> GPU <strong>'+g+'</strong> <small>'+(os?noGraphics?'ПК · GPU кадр':'ПК':'КАДР')+'</small>';
  $('meter').title='F3 • Показатели. '+(os?'Загрузка процессора Windows. ':'Для системных данных откройте APEX 67.exe. CPU • доля интервала кадра на выполнение кода игры. ')+(os&&!noGraphics?'GPU • самый загруженный движок видеокарты.':'GPU • доля кадра по таймеру WebGL, прочерк при отсутствии данных.');
 }
};
meter.init();
