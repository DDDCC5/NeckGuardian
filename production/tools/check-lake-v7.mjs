import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from 'three';
const dir='production/environments/lake-v7',build=JSON.parse(fs.readFileSync(dir+'/build.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(hash(fs.readFileSync(build.source)),build.sourceSha256,'Source was changed');
assert.equal(build.sourceSha256,'475d58cebd36c7265392a8a92a1b7f108e8259d4813a211029e118e9e1de9991');
const bytes=fs.readFileSync(dir+'/lake-v7.glb'),d=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
assert.equal(hash(bytes),build.sha256);
const world=new Map(),corridor=new T.Box3(new T.Vector3(-.8,.5,-3.5),new T.Vector3(.8,2.2,2.2));
function walk(i,parent){const n=d.nodes[i],m=n.matrix?new T.Matrix4().fromArray(n.matrix):new T.Matrix4().compose(new T.Vector3(...(n.translation??[0,0,0])),new T.Quaternion(...(n.rotation??[0,0,0,1])),new T.Vector3(...(n.scale??[1,1,1])));m.premultiply(parent);world.set(i,m);(n.children??[]).forEach(j=>walk(j,m));}
d.scenes[0].nodes.forEach(i=>walk(i,new T.Matrix4()));
function bounds(i){const n=d.nodes[i],box=new T.Box3();if(n.mesh!==undefined)for(const p of d.meshes[n.mesh].primitives){const a=d.accessors[p.attributes.POSITION];box.union(new T.Box3(new T.Vector3(...a.min),new T.Vector3(...a.max)).applyMatrix4(world.get(i)));}for(const j of n.children??[])box.union(bounds(j));return box;}
let triangles=0;const objects=[];
for(const [i]of world){const n=d.nodes[i];if(n.mesh!==undefined)for(const p of d.meshes[n.mesh].primitives)triangles+=d.accessors[p.indices??p.attributes.POSITION].count/3;
 if(/^(LakesideTree_|LowShoreShrub_|Side|Rear|BenchLeg|SeatSlat|BackSupport|BackSlat|ShoreStone_|DistantWoodedHills_|NaturalShoreRosettes|MutedMeadowFlowers)/.test(n.name??'')){const b=bounds(i);objects.push({name:n.name,min:b.min.toArray(),max:b.max.toArray(),intersectsCorridor:b.intersectsBox(corridor)});}}
assert(objects.every(o=>!o.intersectsCorridor),'Selected prop blocks central training corridor');
assert(triangles<900000,'Sample exceeded 900k instance triangle budget');
assert(d.materials.filter(m=>m.name==='NaturalThinLeaves').every(m=>(m.alphaMode??'OPAQUE')==='OPAQUE'),'Near leaves must keep silhouette geometry');
const farLeaves=d.nodes.find(n=>n.name==='DistantWoodedHills_Leaves');const fm=d.materials[d.meshes[farLeaves.mesh].primitives[0].material];assert.equal(fm.name,'DistantIndividualBroadleaves','Distant leaves reused the sky material');assert(!fm.extensions?.KHR_materials_unlit,'Distant leaves must receive scene light');assert(!fm.pbrMetallicRoughness.baseColorTexture,'Distant leaves use geometry colors, not the sky texture');
const audit=JSON.parse(fs.readFileSync(dir+'/asset-audit.json'));assert.equal(audit.validator.numErrors,0);assert.equal(audit.validator.numWarnings,0);assert.equal(audit.sha256,build.sha256);
const report={sourceHashVerified:true,assetHash:build.sha256,instancedTriangles:triangles,meshInstances:[...world.keys()].filter(i=>d.nodes[i].mesh!==undefined).length,selectedPropAabbClear:true,corridor:{min:corridor.min.toArray(),max:corridor.max.toArray()},objects,limitations:['Source AABB gate, not native collision proof.','No headset performance, comfort or visual acceptance established.']};fs.writeFileSync(dir+'/layout-audit.json',JSON.stringify(report,null,2)+'\n');console.log({sourceHashVerified:true,selectedPropAabbClear:true,instancedTriangles:triangles,validator:'0 errors, 0 warnings'});
