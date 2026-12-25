// Standalone binary glTF writer for additional garage models.
// Preserve the game's hierarchy, local matrices, normals, indices and decals.
module.exports=function pack({nodes,mats}){
 const bin=[],doc={asset:{generator:'APEX 67',version:'2.0'},scene:0,scenes:[{nodes:[0]}],materials:[],nodes:[],meshes:[],textures:[],images:[],accessors:[],bufferViews:[],buffers:[]};
 let size=0;
 function add(b){
  const n=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:b.length})-1;
  bin.push(b);size+=b.length;
  if(size%4){bin.push(Buffer.alloc(4-size%4));size+=4-size%4}
  return n;
 }
 function attribute(s,type,position=false){
  const b=Buffer.from(s,'base64'),width={VEC2:2,VEC3:3,SCALAR:1}[type];
  const count=b.length/(width*4),a={bufferView:add(b),componentType:type==='SCALAR'?5125:5126,count,type};
  if(type==='VEC2')for(let j=0;j<count;j++)b.writeFloatLE(1-b.readFloatLE(j*8+4),j*8+4);
  if(position){
   a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
   for(let j=0;j<b.length;j+=4){
    const i=j/4%3,value=b.readFloatLE(j);
    if(!Number.isFinite(value))throw Error('Nonfinite coordinate');
    a.min[i]=Math.min(a.min[i],value);a.max[i]=Math.max(a.max[i],value);
   }
  }
  return doc.accessors.push(a)-1;
 }
 for(const m of mats){
  const paint=m.name==='Body paint',glass=m.opacity<1;
  const pbr={baseColorFactor:[...(m.image?[1,1,1]:m.rgb),m.opacity],metallicFactor:paint?.44:/metal|alloy|steel/i.test(m.name)?.76:.04,roughnessFactor:paint?.23:glass?.13:.49};
  const mat={name:m.name,doubleSided:true,pbrMetallicRoughness:pbr};
  if(glass)mat.alphaMode='BLEND';
  if(m.image){
   const image=doc.images.push({mimeType:'image/png',bufferView:add(Buffer.from(m.image,'base64'))})-1;
   pbr.baseColorTexture={index:doc.textures.push({source:image})-1};
   if(!glass){mat.alphaMode='MASK';mat.alphaCutoff=.38}
  }
  if(m.flat&&!m.image)mat.emissiveFactor=m.rgb.map(x=>Math.min(x*.68,1));
  doc.materials.push(mat);
 }
 for(const n of nodes){
  const node={matrix:n.matrix};if(n.name)node.name=n.name;
  if(n.parent>=0)(doc.nodes[n.parent].children??=[]).push(doc.nodes.length);
  if(n.position){
   const attributes={POSITION:attribute(n.position,'VEC3',true),NORMAL:attribute(n.normal,'VEC3'),TEXCOORD_0:attribute(n.uv,'VEC2')};
   node.mesh=doc.meshes.push({primitives:[{attributes,indices:attribute(n.tris,'SCALAR'),material:n.mat}]})-1;
  }
  doc.nodes.push(node);
 }
 doc.buffers.push({byteLength:size});
 let json=Buffer.from(JSON.stringify(doc));
 if(json.length%4)json=Buffer.concat([json,Buffer.alloc(4-json.length%4,32)]);
 const header=Buffer.alloc(20),chunk=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+size+json.length,8);
 header.writeUInt32LE(json.length,12);header.write('JSON',16);
 chunk.writeUInt32LE(size);chunk.write('BIN',4);
 return Buffer.concat([header,json,chunk,...bin]);
};
