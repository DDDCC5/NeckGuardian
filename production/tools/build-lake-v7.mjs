import fs from 'node:fs';
import crypto from 'node:crypto';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Resvg} from '@resvg/resvg-js';
import {SceneFile} from './environment-glb.mjs';

const directory='production/environments/lake-v7';
const source='production/environments/v6/lake-v6.glb';
const s=new SceneFile(source,directory),d=s.d;
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const world=new Map();
function walk(i,parent){const n=d.nodes[i];const m=n.matrix?new T.Matrix4().fromArray(n.matrix):new T.Matrix4().compose(new T.Vector3(...(n.translation??[0,0,0])),new T.Quaternion(...(n.rotation??[0,0,0,1])),new T.Vector3(...(n.scale??[1,1,1])));m.premultiply(parent);world.set(i,m);(n.children??[]).forEach(j=>walk(j,m));}
d.scenes[0].nodes.forEach(i=>walk(i,new T.Matrix4()));
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function attribute(id){const a=d.accessors[id],v=d.bufferViews[a.bufferView],size=sizes[a.type],bytes={5126:4,5125:4,5123:2,5121:1}[a.componentType];if(!bytes||a.sparse)throw Error('Unsupported source accessor');const view=new DataView(s.bin.buffer,s.bin.byteOffset,s.bin.byteLength);const stride=v.byteStride??size*bytes,offset=(v.byteOffset??0)+(a.byteOffset??0),result=[];for(let i=0;i<a.count;i++)for(let j=0;j<size;j++){const at=offset+i*stride+j*bytes;result.push(a.componentType===5126?view.getFloat32(at,true):a.componentType===5125?view.getUint32(at,true):a.componentType===5123?view.getUint16(at,true):view.getUint8(at));}return result;}
function texture(file,repeat=true){const image=d.images.length;d.images.push({name:file.split('/').at(-1),bufferView:s.append(fs.readFileSync(file)),mimeType:'image/png'});const sampler=d.samplers.length;d.samplers.push({magFilter:9729,minFilter:9987,wrapS:repeat?10497:33071,wrapT:repeat?10497:33071});const index=d.textures.length;d.textures.push({source:image,sampler});return index;}
function mat(name,color,roughness=.82){const id=s.material(name,color);d.materials[id].pbrMetallicRoughness.roughnessFactor=roughness;return id;}
const woodTexture=texture(directory+'/textures/honey-oak-albedo.png');
const oak=mat('HoneyOakRailAndBench','#f5e2c9',.76);d.materials[oak].pbrMetallicRoughness.baseColorTexture={index:woodTexture};
// A static shadow bake from actual source triangles. One isolated group prevents
// double-darkening overlapping canopy triangles. Direction agrees with the warm sun.
const shadowPaths=[];let projectedTriangles=0;
for(const [i,m]of world){const n=d.nodes[i];if(n.mesh===undefined||!/^NaturalThinLeaves|^ConnectedLeafTwigs|^Side|^Rear|tripo/i.test(n.name??''))continue;for(const p of d.meshes[n.mesh].primitives){const positions=attribute(p.attributes.POSITION),indices=p.indices===undefined?Array.from({length:positions.length/3},(_,i)=>i):attribute(p.indices);for(let t=0;t<indices.length;t+=3){const pts=indices.slice(t,t+3).map(j=>new T.Vector3(...positions.slice(j*3,j*3+3)).applyMatrix4(m));if(pts.some(v=>v.y<.018))continue;const q=pts.map(v=>{const h=v.y-.0175;return [v.x+h*20/35,v.z+h*25/35];});if(Math.min(...q.map(v=>v[0]))>3.65||Math.max(...q.map(v=>v[0]))< -3.65||Math.min(...q.map(v=>v[1]))>4.5||Math.max(...q.map(v=>v[1]))< -2.7)continue;shadowPaths.push('<path d="M'+q.map(([x,z])=>`${((x+3.65)/7.3*2048).toFixed(2)},${((z+2.7)/7.2*2048).toFixed(2)}`).join('L')+'Z"/>');projectedTriangles++;}}}
const woodData=fs.readFileSync(directory+'/textures/honey-oak-albedo.png').toString('base64');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048"><defs><filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.5"/></filter></defs><image href="data:image/png;base64,${woodData}" width="2048" height="2048" preserveAspectRatio="none"/><g opacity=".29" filter="url(#soft)" fill="#283d37">${shadowPaths.join('')}</g></svg>`;
const baked=new Resvg(svg).render().asPng();fs.writeFileSync(directory+'/textures/deck-baked-albedo.png',baked);
const deckTexture=texture(directory+'/textures/deck-baked-albedo.png',false);
for(const [i,m]of world){const n=d.nodes[i];if(n.mesh===undefined)continue;for(const p of d.meshes[n.mesh].primitives){if(/^DeckBoard_/.test(n.name)){const positions=attribute(p.attributes.POSITION),uv=[];for(let j=0;j<positions.length;j+=3){const v=new T.Vector3(...positions.slice(j,j+3)).applyMatrix4(m);uv.push((v.x+3.65)/7.3,(v.z+2.7)/7.2);}p.attributes.TEXCOORD_0=s.accessor(new Float32Array(uv),2,5126);const material=structuredClone(d.materials[p.material]);material.name=n.name+'_WarmBakedOak';material.pbrMetallicRoughness={baseColorFactor:[1,1,1,1],baseColorTexture:{index:deckTexture},metallicFactor:0,roughnessFactor:.82};d.materials.push(material);p.material=d.materials.length-1;}else if(/^(Side|Rear|SeatSlat|BackSlat|BackSupport|BenchLeg|PlatformFrame)/.test(n.name)){p.material=oak;const a=attribute(p.attributes.POSITION),uv=[];for(let j=0;j<a.length;j+=3){const [x,y,z]=a.slice(j,j+3);const vertical=/Post|Support|Leg/.test(n.name),alongZ=/Side/.test(n.name)&&!vertical;uv.push(vertical?y/.6:alongZ?z/2:x/2,vertical?(x+z)/.18:alongZ?(x+y)/.18:(y+z)/.18);}p.attributes.TEXCOORD_0=s.accessor(new Float32Array(uv),2,5126);}}}
// Textured sky is a distant shell; terrain and vegetation remain true geometry.
const skyTexture=texture(directory+'/textures/morning-sky.png',false),skyMat=mat('MorningCloudSky','#ffffff');d.materials[skyMat].extensions={KHR_materials_unlit:{}};d.materials[skyMat].pbrMetallicRoughness.baseColorTexture={index:skyTexture};
const sphere=new T.SphereGeometry(130,64,32);sphere.scale(-1,1,1);for(let i=0;i<sphere.attributes.uv.count;i++)sphere.attributes.uv.setY(i,1-sphere.attributes.uv.getY(i));d.nodes[s.node('SoftGradientSky')].mesh=s.geometry(sphere,skyMat);
// Terrain: retain geometry and grass texture, add shore soil, mottling and atmospheric distance.
const terrain=d.meshes[d.nodes[s.node('GrassyShoreAndDistantHills')].mesh].primitives[0];
const tp=attribute(terrain.attributes.POSITION),colors=[];const near=new T.Color('#a8ae82'),far=new T.Color('#a8beb3'),soil=new T.Color('#c1b28f');
for(let j=0;j<tp.length;j+=3){const [x,y,z]=tp.slice(j,j+3),distance=Math.hypot(x,z),haze=T.MathUtils.smoothstep(distance,27,100),v=.92+.07*Math.sin(x*.67)*Math.cos(z*.43)+.035*Math.sin(x*2.1+z*.9);const c=near.clone().lerp(far,haze);if(y<.15)c.lerp(soil,T.MathUtils.clamp((.15-y)*2,0,.65));c.multiplyScalar(v);colors.push(c.r,c.g,c.b);}
terrain.attributes.COLOR_0=s.accessor(new Float32Array(colors),3,5126);
function lakeY(x,z){const shore=-2.2-.052*x*x,t=T.MathUtils.clamp((z-shore+.55)/1.1,0,1);let y=-.98+t*t*(3-2*t)*.91+.022*Math.sin(x*.37)*Math.cos(z*.51)*t;for(const [a,b,h,r]of [[-23,-40,5.6,220],[18,-50,8.4,235],[0,-75,5.3,280],[39,-30,6.2,200],[-45,-14,4.4,190],[0,36,3.6,180],[-27,24,3.4,210],[25,36,4.3,190]])y+=h*Math.exp(-((x-a)**2+(z-b)**2)/r);return y;}
// Merge distant crowns into six batches, rather than hundreds of mesh owners.
const crownPositions=[],crownColors=[],crownIndices=[],branchGeometries=[];let farTreeCount=0;
const palette=['#405d3a','#57733f','#3e6346','#69804a','#4b693f','#6b8050'].map(c=>new T.Color(c));
for(let i=0;i<440;i++){
 const x=(s.random()-.5)*104,z=-20-s.random()*67,y=lakeY(x,z);
 if(y<.35||Math.hypot(x,z)<23)continue;
 const h=.65+s.random()*.75,r=.5+s.random()*.45;
 const trunk=new T.CylinderGeometry(.025,.055,h*.85,5);trunk.translate(x,y+h*.425,z);branchGeometries.push(trunk);
 for(let k=0;k<115;k++){
  const a=s.random()*Math.PI*2,t=s.random()*2-1,rad=r*Math.cbrt(s.random()),level=Math.sqrt(1-t*t);
  const center=new T.Vector3(x+Math.cos(a)*level*rad,y+h*.85+t*h*.38,z+Math.sin(a)*level*rad);
  const length=.16+s.random()*.10,width=length*(.33+s.random()*.15);
  const q=new T.Quaternion().setFromEuler(new T.Euler((s.random()-.5)*2.2,s.random()*6.28,(s.random()-.5)*1.8));
  const vertices=[[0,-length,0],[-width,-length*.35,0],[-width*.8,length*.4,0],[0,length,0],[width*.8,length*.4,0],[width,-length*.35,0],[0,0,.015]].map(v=>new T.Vector3(...v).applyQuaternion(q).add(center));
  const color=palette[i%6].clone().multiplyScalar(.7+s.random()*.5);
  const base=crownPositions.length/3;for(const v of vertices){crownPositions.push(...v.toArray());crownColors.push(color.r,color.g,color.b);}for(let e=0;e<6;e++)crownIndices.push(base+6,base+e,base+(e+1)%6);
 }
 farTreeCount++;
}
const crownGeometry=new T.BufferGeometry();crownGeometry.setAttribute('position',new T.Float32BufferAttribute(crownPositions,3));crownGeometry.setAttribute('color',new T.Float32BufferAttribute(crownColors,3));crownGeometry.setIndex(crownIndices);crownGeometry.computeVertexNormals();
const distantLeaf=mat('DistantIndividualBroadleaves','#ffffff',.95);d.materials[distantLeaf].doubleSided=true;
s.shape('DistantWoodedHills_Leaves',crownGeometry,distantLeaf,0);
s.shape('DistantWoodedHills_Trunks',mergeGeometries(branchGeometries),mat('DistantWarmBark','#65573e'),0);
// Small irregular ground rosettes and muted flower sprays, restricted to side banks.
const bankPlants=[],flowers=[];
for(let n=0;n<46;n++){
 const x=(n%2?-1:1)*(3.95+s.random()*2),z=-2+s.random()*5,y=lakeY(x,z);
 if(y<-.12)continue;
 for(let k=0;k<7;k++){
  const a=k/7*Math.PI*2+s.random()*.4,h=.12+s.random()*.18,L=.17+s.random()*.17,w=.02+s.random()*.018,positions=[],indices=[];
  for(let j=0;j<=5;j++){const t=j/5,bend=L*t*t,width=w*Math.sin(Math.PI*t),yy=y+h*Math.sin(t*Math.PI*.62);for(const side of [-1,1])positions.push(x+Math.cos(a)*bend+side*Math.sin(a)*width,yy,z+Math.sin(a)*bend-side*Math.cos(a)*width);}
  for(let j=0;j<5;j++)indices.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2);
  const triPositions=[];for(let f=0;f<indices.length;f+=3){const a=new T.Vector3(...positions.slice(indices[f]*3,indices[f]*3+3)),b=new T.Vector3(...positions.slice(indices[f+1]*3,indices[f+1]*3+3)),c=new T.Vector3(...positions.slice(indices[f+2]*3,indices[f+2]*3+3));if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()>1e-14)triPositions.push(...a.toArray(),...b.toArray(),...c.toArray());}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(triPositions,3));g.computeVertexNormals();bankPlants.push(g);
 }
 if(n%3===0)for(let k=0;k<9;k++){const g=new T.IcosahedronGeometry(.014+s.random()*.008,1);g.scale(1,.65,1);g.translate(x+(s.random()-.5)*.18,y+.22+s.random()*.15,z+(s.random()-.5)*.18);flowers.push(g);}
}
const bankMat=mat('SoftShoreRosettes','#6d8147',.95);d.materials[bankMat].doubleSided=true;
s.shape('NaturalShoreRosettes',mergeGeometries(bankPlants),bankMat,0);
s.shape('MutedMeadowFlowers',mergeGeometries(flowers),mat('QuietLilacFlowers','#bc9fae',.9),0);
// Physically non-metallic, quiet blue-green water. Keep exported normal map/tangents.
const wp=d.meshes[d.nodes[s.node('QuietLakeSurface')].mesh].primitives[0],wm=d.materials[wp.material];wm.name='QuietTealLake';wm.pbrMetallicRoughness.baseColorFactor=[...new T.Color('#548d86').toArray(),.98];wm.pbrMetallicRoughness.metallicFactor=.02;wm.pbrMetallicRoughness.roughnessFactor=.18;wm.normalTexture.scale=.28;wm.alphaMode='OPAQUE';wm.pbrMetallicRoughness.baseColorFactor[3]=1;
// Hide old graphic rings; the actual normal-mapped water replaces these repeated arcs.
d.nodes[0].children=d.nodes[0].children.filter(i=>!/^SurfaceRipple_/.test(d.nodes[i].name??''));
d.nodes[0].name='NeckGuardian_Lake_v7';
const metadata={theme:'lake',units:'meters',eye:[0,1.25,1.8],forward:'-Z',source:source,sourceSha256:sha(source),approvedConcept:'../v7-concept/lake-warm-semi-realistic-v7-concept.png',changes:['AI-produced oak albedo and sky-only dome texture','Geometry-projected static canopy/rail shadows baked into deck albedo','Tinted shoreline and merged individual-leaf distant trees','Non-metallic quiet teal water; original normal/tangent geometry retained'],shadowBake:{projectedTriangles,direction:[20,-35,25],resolution:[2048,2048],static:true},farTreeCount,paidGeneration:false,nativeVerified:false,originalTrainingAssetsUnchanged:true,limitations:['Browser lighting is a sample, not native visual acceptance.','No native fog, live shadows, planar reflection or wave animation implemented in this asset.','Distant vegetation uses actual small pointed leaf geometry, not billboard or canopy blobs.']};
s.write('lake-v7',metadata);
fs.writeFileSync(directory+'/build.json',JSON.stringify({...metadata,sha256:sha(directory+'/lake-v7.glb'),textures:['honey-oak-albedo.png','morning-sky.png','deck-baked-albedo.png'].map(name=>({name,sha256:sha(directory+'/textures/'+name)}))},null,2)+'\n');
console.log({projectedTriangles,farTreeCount});
