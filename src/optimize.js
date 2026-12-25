// Preserve the original index/instance order, including coplanar surfaces.
// A block is discarded only if every camera (including mirrors and the
// shadow light) excludes its complete bounding volume.
class Visibility{
 constructor(scene){
  this.main=new T.Frustum();this.mirror=new T.Frustum();this.matrix=new T.Matrix4();this.jobs=[];
  scene.updateMatrixWorld(true);
  scene.traverse(m=>{
   if(!m.isMesh||!m.frustumCulled)return;
   m.matrixAutoUpdate=false;
   const g=m.geometry,inst=m.isInstancedMesh;
   if(!inst&&(!g.index||g.index.count<700||!m.matrixWorld.equals(new T.Matrix4())))return;
   const attributes=inst?[m.instanceMatrix,m.instanceColor].filter(Boolean):[g.index];
   const buffers=attributes.map(a=>{a.setUsage(T.DynamicDrawUsage);return a.array.slice()});
   const n=inst?m.count:g.index.count,size=inst?10:144,blocks=[];
   if(!g.boundingSphere)g.computeBoundingSphere();
   if(inst)m.computeBoundingSphere();
   const pos=new V(),mix=new T.Sphere(),mat=new T.Matrix4();
   for(let i=0;i<n;i+=size){
    const end=Math.min(n,i+size),sphere=new T.Sphere(),box=new T.Box3();
    for(let j=i;j<end;j++){
     if(inst){
      m.getMatrixAt(j,mat);mix.copy(g.boundingSphere).applyMatrix4(mat);
      // A tree's depth pass and camera pass may use different orientations.
      sphere.union(mix);
     }else box.expandByPoint(pos.fromBufferAttribute(g.attributes.position,buffers[0][j]));
    }
    if(!inst)box.getBoundingSphere(sphere);
    sphere.radius+=.35;blocks.push({i,end,sphere,active:true});
   }
   this.jobs.push({m,g,inst,blocks,attributes,buffers});
  });
 }
 prepare(cam,env,rear){
  const frustum=(c,f)=>{c.updateMatrixWorld();return f.setFromProjectionMatrix(this.matrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))};
  const main=frustum(cam,this.main),mirror=rear&&frustum(rear,this.mirror),key=env.key;
  let shadow;
  if(key.castShadow&&cfg.quality){
   key.target.updateMatrixWorld();key.updateMatrixWorld();key.shadow.updateMatrices(key);shadow=key.shadow.getFrustum();
  }
  for(const {m,g,inst,blocks,attributes,buffers} of this.jobs){
   let changed=false;
   for(const b of blocks){
    const s=b.sphere,active=!!(main.intersectsSphere(s)||mirror?.intersectsSphere(s)||(m.castShadow&&shadow?.intersectsSphere(s)));
    if(active!==b.active){changed=true;b.active=active}
   }
   if(!changed)continue;
   let count=0;
   for(const {i,end,active} of blocks)if(active){
    for(let k=0;k<attributes.length;k++){
     const a=attributes[k],stride=a.itemSize;
     a.array.set(buffers[k].subarray(i*stride,end*stride),count*stride);
    }
    count+=end-i;
   }
   for(const a of attributes)a.needsUpdate=true;
   if(inst)m.count=count;else g.setDrawRange(0,count);
  }
 }
}
function writeLabel(id,value){
 const el=$(id),s=String(value);
 if(el.textContent!==s)el.textContent=s;
}
