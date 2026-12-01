import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {SceneFile} from './environment-glb.mjs';
import {hash,readAttribute,worldMatrices} from './environment-authoring.mjs';
const out='production/environments/forest-study-v7',corridor=new T.Box3(new T.Vector3(-.8,.5,-3.5),new T.Vector3(.8,2.2,2.2));
const originals={forest:'b8b08636246746325bb0485482a373c453ebb7c969dfd5209c612d22078eb002',study:'81c7e73329bd92fdac620b4c81d09d4038051264cd144201dd93d6ef0ff96ae1'};
for(const theme of ['forest','study']){
 const file=`${out}/${theme}-v7.glb`,s=new SceneFile(file,out),d=s.d,world=worldMatrices(s),meta=JSON.parse(fs.readFileSync(`${out}/${theme}-build.json`)),audit=JSON.parse(fs.readFileSync(`${out}/${theme}-audit.json`));
 assert.equal(hash(meta.source),originals[theme],'Original v6 changed');assert.equal(meta.sourceSha256,originals[theme]);assert.equal(hash(file),meta.sha256);assert.equal(audit.sha256,meta.sha256);
 assert.equal(audit.validator.numErrors,0);assert.equal(audit.validator.numWarnings,0);assert.equal(audit.validator.truncated,false);
 for(const mesh of d.meshes)for(const p of mesh.primitives){const m=d.materials[p.material];for(const t of [m.pbrMetallicRoughness?.baseColorTexture,m.pbrMetallicRoughness?.metallicRoughnessTexture,m.normalTexture,m.occlusionTexture,m.emissiveTexture])if(t)assert(p.attributes['TEXCOORD_'+(t.extensions?.KHR_texture_transform?.texCoord??t.texCoord??0)]!==undefined,'Missing UV binding');if(m.name?.includes('Leaves')||m.name?.startsWith('NaturalThinLeaves_'))assert(!m.extensions?.KHR_materials_unlit,'Leaves reused unlit sky material');}
 assert(d.materials.filter(m=>m.name?.startsWith('NaturalThinLeaves')).every(m=>(m.alphaMode??'OPAQUE')==='OPAQUE'&&m.doubleSided),'Near leaves must remain opaque silhouette geometry');
 function bounds(i){const n=d.nodes[i],box=new T.Box3();if(n.mesh!==undefined)for(const p of d.meshes[n.mesh].primitives){const a=d.accessors[p.attributes.POSITION];box.union(new T.Box3(new T.Vector3(...a.min),new T.Vector3(...a.max)).applyMatrix4(world.get(i)));}for(const j of n.children??[])box.union(bounds(j));return box;}
 if(theme==='study')assert(bounds(s.node('WindowGarden')).max.z<=-4.94,'Outdoor terrain enters the study floor');
 const objects=[],merged=[];let triangles=0,meshInstances=0;
 for(const [i,matrix]of world){const n=d.nodes[i];if(n.mesh!==undefined){meshInstances++;for(const p of d.meshes[n.mesh].primitives)triangles+=d.accessors[p.indices??p.attributes.POSITION].count/3;}
 if(/^(ForestTree_|OakBookshelf$|WritingDesk$|DeskChair$|ReadingSofa$|IndoorPlant$|PleatedLinenCurtain_|BotanicalWallArt$|OakWallPlinth|OakRearPlinth)/.test(n.name??'')){const b=bounds(i);objects.push({name:n.name,min:b.min.toArray(),max:b.max.toArray(),intersectsCorridor:b.intersectsBox(corridor)});}
 if(/^(LayeredForestDistance|WindowGardenDistance)/.test(n.name??'')&&n.mesh!==undefined){let hits=0;for(const p of d.meshes[n.mesh].primitives){const pos=readAttribute(s,p.attributes.POSITION),idx=p.indices===undefined?Array.from({length:pos.length/3},(_,i)=>i):readAttribute(s,p.indices);for(let j=0;j<idx.length;j+=3){const points=idx.slice(j,j+3).map(k=>new T.Vector3(...pos.slice(k*3,k*3+3)).applyMatrix4(matrix));if(corridor.intersectsTriangle(new T.Triangle(...points)))hits++;}}merged.push({name:n.name,triangleCorridorIntersections:hits});}}
 assert(objects.every(o=>!o.intersectsCorridor),'Selected prop AABB crosses corridor: '+JSON.stringify(objects.filter(o=>o.intersectsCorridor)));assert(merged.every(o=>o.triangleCorridorIntersections===0),'Merged background tree geometry crosses corridor');assert(triangles<(theme==='forest'?1000000:250000),'Triangle budget exceeded');
 const result={theme,assetSha256:meta.sha256,sourceSha256:originals[theme],instancedTriangles:triangles,meshInstances,materialCount:d.materials.length,selectedPropAabbClear:true,mergedPropTriangleCorridorClear:true,corridor:{min:corridor.min.toArray(),max:corridor.max.toArray()},objects,merged,nativeVerified:false,limitations:['Source geometry checks, not native collision or placement proof.','No headset visual, comfort, draw-call or FPS acceptance.']};fs.writeFileSync(`${out}/${theme}-layout.json`,JSON.stringify(result,null,2)+'\n');console.log(theme,triangles,meshInstances,'corridor clear; full validator 0 errors/0 warnings');
}
