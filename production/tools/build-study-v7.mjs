import fs from 'node:fs';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Resvg} from '@resvg/resvg-js';
import {SceneFile} from './environment-glb.mjs';
import {hash,dataUri,readAttribute,worldMatrices,addTexture,material,replaceSky,removeNames,cleanGeometry,leafGeometry,mergeShapes,applyBoxUV,smallTrees,clipPrimitiveToMaxZ} from './environment-authoring.mjs';
const out='production/environments/forest-study-v7',source='production/environments/v6/study-v6.glb',s=new SceneFile(source,out),d=s.d;
replaceSky(s);
// The original full terrain sheet crossed the room floor near the front-right corner.
const gardenNode=d.nodes[s.node('WindowGarden')],gardenPrimitive=d.meshes[gardenNode.mesh].primitives[0];
gardenNode.mesh=s.geometry(clipPrimitiveToMaxZ(s,gardenPrimitive,-4.95),gardenPrimitive.material);
const oakTexture=addTexture(s,'production/environments/lake-v7/textures/honey-oak-albedo.png'),linenTexture=addTexture(s,out+'/textures/ivory-linen-albedo.png');
const oak=material(s,'NaturalHoneyOak','#f7ead7',oakTexture,.76),darkOak=material(s,'WarmOakStructure','#c4a27e',oakTexture,.83),linen=material(s,'SoftIvoryLinen','#ffffff',linenTexture,.96),sage=material(s,'SageWovenUpholstery','#a3b393',linenTexture,.98),ceramic=material(s,'MatteCreamCeramic','#e3d8bc',undefined,.72),pages=material(s,'IvoryBookPages','#d9d2bf',undefined,.98);
const sourceNodes=d.nodes.slice();
for(const n of sourceNodes){if(n.mesh===undefined)continue;if(/^(Bookcase|ShelfBoard|DeskTop|DeskLeg|ChairLeg|SofaFoot|WindowMullion|WindowRail)/.test(n.name??'')){
 const p=d.meshes[n.mesh].primitives[0],a=d.accessors[p.attributes.POSITION],size=new T.Vector3(...a.max).sub(new T.Vector3(...a.min)),center=new T.Vector3(...a.max).add(new T.Vector3(...a.min)).multiplyScalar(.5),g=new RoundedBoxGeometry(size.x,size.y,size.z,2,Math.min(.035,Math.min(size.x,size.y,size.z)*.2));g.translate(...center.toArray());n.mesh=s.geometry(g,/Leg|Foot|Back/.test(n.name)?darkOak:oak);applyBoxUV(s,n,/Leg|Foot|Back/.test(n.name)?darkOak:oak);
 }else if(/ChairSeat|ChairBack|SofaBase|SofaBack|SofaArm/.test(n.name??'')){applyBoxUV(s,n,sage);for(const p of d.meshes[n.mesh].primitives){const a=readAttribute(s,p.attributes.TEXCOORD_0).map(v=>v*8);p.attributes.TEXCOORD_0=s.accessor(new Float32Array(a),2,5126);}}else if(/SofaCushion|ReadingRug/.test(n.name??'')){applyBoxUV(s,n,linen);for(const p of d.meshes[n.mesh].primitives){const a=readAttribute(s,p.attributes.TEXCOORD_0).map(v=>v*8);p.attributes.TEXCOORD_0=s.accessor(new Float32Array(a),2,5126);}}else if(n.name==='CeramicPot'){for(const p of d.meshes[n.mesh].primitives)p.material=ceramic;}}
// Full floor bake: grain, staggered plank joints, window openings and contact shade.
const size=4096,W=9.2,D=10.2,minX=-4.6,minZ=-4.9,px=(x,z)=>`${((x-minX)/W*size).toFixed(1)},${((z-minZ)/D*size).toFixed(1)}`;
let seams='',tints='';for(let row=0;row<=48;row++){const y=row/48*size;seams+=`<path d="M0,${y}H4096"/>`;for(let j=-1;j<4;j++){const x=(j*3.3+(row%3)*1.1+4.6)/W*size;seams+=`<path d="M${x},${y}v${size/48}"/>`;}if(row%4===0)tints+=`<rect x="0" y="${y}" width="4096" height="${size/48}" fill="#6f5233" opacity=".035"/>`;}
let daylight='';for(const [x0,x1]of [[-2.865,-1.015],[-.945,.945],[1.015,2.865]])for(const [y0,y1]of [[.485,1.615],[1.685,2.865]]){const points=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>px(x+(y+.01)*18/22,-4.91+(y+.01)*35/22));daylight+=`<path d="M${points.join('L')}Z"/>`;}
let contacts='';for(const [x,z,rx,rz]of [[-3.85,-1.6,.7,1.2],[-3.75,-3.8,.42,.35],[3.75,-3.8,.42,.35],[-.55,4.25,1.5,.6],...[[-.85,-.34],[-.85,.34],[.85,-.34],[.85,.34]].map(([x,z])=>[2.9+x,-1.1+z,.11,.1])]){const [cx,cy]=px(x,z).split(',');contacts+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx/W*size}" ry="${rz/D*size}" fill="url(#contact)"/>`;}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="4096"><defs><pattern id="wood" width="4096" height="1024" patternUnits="userSpaceOnUse"><image href="${dataUri('production/environments/lake-v7/textures/honey-oak-albedo.png')}" width="4096" height="1024" preserveAspectRatio="none"/></pattern><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter><radialGradient id="contact"><stop stop-color="#241e13" stop-opacity=".35"/><stop offset="1" stop-color="#241e13" stop-opacity="0"/></radialGradient></defs><rect width="4096" height="4096" fill="url(#wood)"/>${tints}<g stroke="#61472f" stroke-width="1.3" opacity=".38">${seams}</g><rect width="4096" height="4096" fill="#292d25" opacity=".16"/><g fill="#fff2c9" opacity=".25" filter="url(#soft)">${daylight}</g>${contacts}</svg>`;
fs.writeFileSync(out+'/textures/study-floor-baked.png',new Resvg(svg).render().asPng());
const floorMat=material(s,'OakFloorBakedWindowLight','#ffffff',addTexture(s,out+'/textures/study-floor-baked.png',false),.88),floor=d.nodes[s.node('WoodFloor')];
for(const p of d.meshes[floor.mesh].primitives){const positions=readAttribute(s,p.attributes.POSITION),uv=[];for(let i=0;i<positions.length;i+=3)uv.push((positions[i]+4.6)/9.2,(positions[i+2]+.2+4.9)/10.2);p.attributes.TEXCOORD_0=s.accessor(new Float32Array(uv),2,5126);p.material=floorMat;}
removeNames(s,/^(FloorSeam|Book|SpineBand|PlantLeaf|LampStem|LampBase|LampShade|WarmLampBulb)$/);
// Separate pages and rounded cover shells, merged by material to avoid a draw per book.
const shelf=s.node('OakBookshelf'),batches=Array.from({length:7},()=>[]),bookColors=['#7f9376','#b19b74','#a98368','#bdb39b','#698a80','#89988b'];let bookCount=0;
for(let row=0;row<4;row++){let x=-.84;const base=.14+row*.53+.028;while(x<.76){const w=.055+s.random()*.075,h=.26+s.random()*.17,depth=.25+s.random()*.04,color=Math.floor(s.random()*6),cx=x+w/2;const body=new RoundedBoxGeometry(w-.009,h-.012,depth-.015,1,.003);body.translate(cx,base+h/2,-.013);batches[6].push(body);
 for(const side of [-1,1]){const cover=new RoundedBoxGeometry(.004,h,depth,1,.0015);cover.translate(cx+side*(w/2-.002),base+h/2,-.025);batches[color].push(cover);}
 const spine=new RoundedBoxGeometry(w,h,.012,2,.004);spine.translate(cx,base+h/2,-.025-depth/2);batches[color].push(spine);
 for(const ratio of [.18,.82]){const band=new T.BoxGeometry(w*.85,.006,.002);band.translate(cx,base+h*ratio,-.032-depth/2);batches[6].push(band);}x+=w+.012+s.random()*.01;bookCount++;}}
for(let i=0;i<7;i++)mergeShapes(s,i===6?'VisibleBookPages':'RoundedBookCovers_'+i,batches[i],i===6?pages:material(s,'MutedBookCover_'+i,bookColors[i],undefined,.88),shelf);
// Narrow gathered side curtains: real pleated fabric geometry, not flat cards.
for(const side of [-1,1]){const g=new T.PlaneGeometry(.57,2.73,48,28),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),t=(y+1.365)/2.73,fold=.047*Math.cos((x+.285)/.57*Math.PI*10),hem=.018*Math.cos((x+.285)/.57*Math.PI*10);p.setXYZ(i,x, y+hem*(1-t),fold*(.8+.2*(1-t)));uv.setXY(i,(x+.285)*6,(1-t)*12);}g.computeVertexNormals();const id=s.shape('PleatedLinenCurtain_'+(side<0?'Left':'Right'),g,linen,0,[side*3.14,1.51,-4.69]);d.materials[linen].doubleSided=true;}
const rod=new T.CylinderGeometry(.018,.018,6.95,16);rod.rotateZ(Math.PI/2);s.shape('CurtainOakRod',rod,darkOak,0,[0,3.025,-4.67]);
for(const side of [-1,1])s.shape('CurtainRodFinial',new T.SphereGeometry(.038,12,8),darkOak,0,[side*3.5,3.025,-4.67]);
// Plinths and subtle wall trim ground the furniture and finish the room edges.
for(const side of [-1,1])s.shape('OakWallPlinth',new RoundedBoxGeometry(.025,.075,10.05,1,.008),oak,0,[side*4.565,.032,.2]);
s.shape('OakRearPlinth',new RoundedBoxGeometry(9.15,.075,.025,1,.008),oak,0,[0,.032,5.265]);
// Finish the rear reading corner with soft cushions and a simple botanical relief.
const sofa=s.node('ReadingSofa');
for(const side of [-1,1]){const g=new RoundedBoxGeometry(.39,.39,.13,3,.055);g.rotateZ(side*.18);g.rotateX(.1);for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setXY(i,g.attributes.uv.getX(i)*6,g.attributes.uv.getY(i)*6);s.shape('LooseReadingCushion',g,side<0?linen:sage,sofa,[side*.82,.74,.2]);}
const picture=s.group('BotanicalWallArt',0,[-.55,1.75,5.235]);s.box('ArtPaper',1.18,.76,.018,0,0,0,pages,picture);
for(const side of [-1,1]){s.shape('OakArtFrame',new RoundedBoxGeometry(.025,.8,.035,1,.005),oak,picture,[side*.608,0,-.008]);s.shape('OakArtFrame',new RoundedBoxGeometry(1.24,.025,.035,1,.005),oak,picture,[0,side*.393,-.008]);}
const motif=material(s,'BotanicalArtSage','#91a187',undefined,.98),terracotta=material(s,'BotanicalArtWarmCircle','#c5a58a',undefined,.98),circle=new T.CircleGeometry(.16,40);circle.rotateY(Math.PI);s.shape('QuietSunMotif',circle,terracotta,picture,[.22,.12,-.011]);
for(let j=0;j<6;j++){const g=leafGeometry(.14,.042,.001);g.rotateZ((j%2?-1:1)*.72);s.shape('PrintedBotanicalLeaf',g,motif,picture,[-.15+(j%2?.025:-.025),-.24+j*.075,-.013]);}
s.shape('PrintedStem',new T.CylinderGeometry(.003,.003,.48,6),motif,picture,[-.15,-.015,-.014]);
// Individual bent botanical leaves connected to stems; preserve the original side positions.
const leafMats=['#567440','#748b4c','#688344'].map((c,i)=>{const id=material(s,'BotanicalLeaf_'+i,c,undefined,.83);d.materials[id].doubleSided=true;return id;}),stemMat=material(s,'PlantStem','#64733f',undefined,.95);
const plants=d.nodes.map((n,i)=>n.name==='IndoorPlant'?i:-1).filter(i=>i>=0);let plantLeaves=0;
for(const [index,parent]of plants.entries()){const leafBatches=[[],[],[]],stems=[];for(let j=0;j<(index===0?13:22);j++){const a=j*2.399,L=index===0?.29+s.random()*.19:.19+s.random()*.12,reach=.16+s.random()*.19,h=.52+s.random()*.36,end=new T.Vector3(Math.sin(a)*reach,h,Math.cos(a)*reach),curve=new T.QuadraticBezierCurve3(new T.Vector3(0,.38,0),new T.Vector3(end.x*.4,h*.7,end.z*.4),end);stems.push(new T.TubeGeometry(curve,8,.004,5,false));const leaf=leafGeometry(L,L*(index===0?.29:.25),L*.25),q=new T.Quaternion().setFromEuler(new T.Euler(.5+s.random()*.5,a,(s.random()-.5)*.3));leaf.applyQuaternion(q);leaf.translate(...end.toArray());leafBatches[j%3].push(leaf);plantLeaves++;}leafBatches.forEach((list,i)=>mergeShapes(s,'NaturalPlantLeaves_'+i,list,leafMats[i],parent));mergeShapes(s,'ConnectedPlantStems',stems,stemMat,parent);}
// Open ceramic mug and restrained green notebook cover at the outer desk edge.
const desk=s.node('WritingDesk'),profile=[[.046,0],[.055,.006],[.063,.13],[.06,.136],[.054,.132],[.048,.016],[0,.016]].map(v=>new T.Vector2(...v));s.shape('CeramicCup',new T.LatheGeometry(profile,32),ceramic,desk,[.65,.786,0]);
const handle=new T.TorusGeometry(.046,.01,8,20,Math.PI*1.6);handle.rotateZ(-Math.PI*.8);s.shape('CeramicCupHandle',handle,ceramic,desk,[.719,.861,0]);
s.shape('NotebookSageCover',new RoundedBoxGeometry(.295,.005,.215,1,.002),material(s,'NotebookSage','#819571',undefined,.9),desk,[-.2,.816,0]);
// Outside the real window opening: actual low-cost leaf geometry and cool far layers.
const garden=(x,z)=>-.2+2.8*Math.exp(-((x-12)**2+(z+22)**2)/140)+2*Math.exp(-((x+15)**2+(z+28)**2)/160),trees=[];for(let i=0;i<20;i++){const x=(s.random()-.5)*40,z=-14-s.random()*24;trees.push([x,z,1.5+s.random()*1.5]);}smallTrees(s,trees,garden,'WindowGardenDistance');
d.nodes[0].name='NeckGuardian_Study_v7';const meta={theme:'study',source,sourceSha256:hash(source),units:'meters',eye:[0,1.25,1.8],sunPosition:[-18,22,-35],gardenMaxZ:-4.95,bookCount,plantLeaves,windowShadow:{static:true,resolution:[4096,4096],openings:6},changes:['Warm oak UVs and rounded furniture edges','Staggered oak floor with baked window light/contact shade','Batched visible book pages, cover shells and spine bands','Pleated linen curtains, connected botanical leaves, ceramic cup and plinths','Modeled outdoor leaf trees and cloud sky'],nativeVerified:false,paidTripoTasks:0};
s.write('study-v7',meta);fs.writeFileSync(out+'/study-build.json',JSON.stringify({...meta,sha256:hash(out+'/study-v7.glb')},null,2)+'\n');console.log({bookCount,plantLeaves});
