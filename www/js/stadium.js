import * as T from '../lib/three.module.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {CFG,randomSeed,clamp} from './config.js';
import {STADIUMS} from './content.js';
const F=CFG.field,TAU=Math.PI*2;
const mat=(c,rough=.78,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const CM=new T.Color(),dummy=new T.Object3D();
function mesh(g,geom,m,x=0,y=0,z=0){const q=new T.Mesh(geom,m);q.position.set(x,y,z);g.add(q);return q;}
function box(g,w,h,d,m,x=0,y=0,z=0){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);}
function cylinder(g,a,b,h,m,x=0,y=0,z=0,n=12){return mesh(g,new T.CylinderGeometry(a,b,h,n),m,x,y,z);}
function sphere(g,r,m,x,y,z){return mesh(g,new T.SphereGeometry(r,12,8),m,x,y,z);}
function tube(g,points,r,m){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(2,points.length*3),r,8,false),m);}
function line(g,a,b,width,m,y=.026){const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),q=box(g,width,.017,d+.02,m,(a[0]+b[0])/2,y,(a[1]+b[1])/2);q.rotation.y=Math.atan2(dx,dz);return q;}
function arc(g,x,z,r,start,end,m,width=.105,n=52){const p=[];for(let i=0;i<=n;i++){const a=start+(end-start)*i/n;p.push([x+Math.cos(a)*r,z+Math.sin(a)*r]);}for(let i=1;i<p.length;i++)line(g,p[i-1],p[i],width,m);}
function marking(g,c){
 const m=mat(c,.92);const X=F.halfX,Z=F.halfZ;
 for(const s of [-1,1]){line(g,[-X,s*Z],[X,s*Z],.13,m);line(g,[s*X,-Z],[s*X,Z],.13,m);
 const p=s*X,p2=s*25;line(g,[p2,-13],[p2,13],.12,m);line(g,[p,-13],[p2,-13],.12,m);line(g,[p,13],[p2,13],.12,m);
 const gs=s*30.1;line(g,[gs,-7.3],[gs,7.3],.12,m);line(g,[p,-7.3],[gs,-7.3],.12,m);line(g,[p,7.3],[gs,7.3],.12,m);
 mesh(g,new T.CircleGeometry(.16,12).rotateX(-Math.PI/2),m,s*26.4,.035,0);
 arc(g,s*26.4,0,5.2,s===1?Math.PI*.59:-Math.PI*.41,s===1?Math.PI*1.41:Math.PI*.41,m,.10,30);
 for(const z of [-Z,Z])arc(g,p,z,1,s===1?(z>0?Math.PI:Math.PI*.5):(z>0?-Math.PI*.5:0),s===1?(z>0?Math.PI*1.5:Math.PI):(z>0?0:Math.PI*.5),m,.09,10);
 }
 line(g,[0,-Z],[0,Z],.13,m);arc(g,0,0,5.8,0,TAU,m);mesh(g,new T.CircleGeometry(.17,16).rotateX(-Math.PI/2),m,0,.035,0);
}
function makePitch(theme,rand){
 const g=new T.PlaneGeometry(76,50,76,50).rotateX(-Math.PI/2),a=g.attributes.position,co=new Float32Array(a.count*3);
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i), stripe=((Math.floor((x+38)/5.4)%2)+2)%2;
  const grass=['grass','forest','mountain','night','sky'].includes(theme.kind);
  CM.set(theme.base).lerp(new T.Color(theme.accent),(grass?stripe*.60+.04:.25)+rand()*.055);
  const variation=1+(rand()-.5)*.045+.012*Math.sin(x*.8+z*.67);CM.multiplyScalar(variation);CM.toArray(co,i*3);
 }
 g.setAttribute('color',new T.BufferAttribute(co,3));const meshMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.0});
 // Subtle turf weave in world space: real plane and physically handled surface.
 meshMat.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 fieldP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldP=position;');shader.fragmentShader='varying vec3 fieldP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float f=fract(sin(dot(floor(fieldP.xz*36.),vec2(127.1,311.7)))*43758.5453);
 float visible=1.-smoothstep(.02,.06,max(fwidth(fieldP.x),fwidth(fieldP.z)));
 float broad=sin(fieldP.x*1.7+sin(fieldP.z*.65))*sin(fieldP.z*1.9); diffuseColor.rgb*=1.+visible*(f-.5)*.19+broad*.025;`);};
 const q=new T.Mesh(g,meshMat);q.receiveShadow=true;return q;
}
function makeGoal(s,root){
 const x=s*F.halfX,Z=F.goalHalfZ,H=F.goalHeight,D=F.goalDepth,g=new T.Group();root.add(g);
 const white=mat(0xf4f4e9,.38,.15),dark=mat(0xc5d4db,.55,.14);
 for(const side of [-1,1]){
  cylinder(g,F.postRadius,F.postRadius,H,white,x,H/2,side*Z,16);
  tube(g,[[x,0,side*Z],[x+s*D,0,side*Z],[x+s*D,H*.80,side*Z],[x,H,side*Z]],.055,dark);
 }
 const c=cylinder(g,F.postRadius,F.postRadius,Z*2+F.postRadius,white,x,H,0,16);c.rotation.x=Math.PI/2;
 const positions=[];function seg(a,b){positions.push(...a,...b);}
 const n=23,h=9,dn=6;
 for(let i=0;i<=n;i++){const z=-Z+2*Z*i/n;seg([x,H,z],[x+s*D,H*.80,z]);seg([x+s*D,0,z],[x+s*D,H*.80,z]);}
 for(let i=0;i<=h;i++){const y=H*.80*i/h;seg([x+s*D,y,-Z],[x+s*D,y,Z]);for(const side of [-1,1])seg([x,y/ .80,side*Z],[x+s*D,y,side*Z]);}
 for(let i=0;i<=dn;i++){const xx=x+s*D*i/dn,y=H*(1-.2*i/dn);seg([xx,y,-Z],[xx,y,Z]);for(const side of [-1,1])seg([xx,0,side*Z],[xx,y,side*Z]);}
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(positions,3));const net=new T.LineSegments(b,new T.LineBasicMaterial({color:0xf5f9ee,transparent:true,opacity:.82}));g.add(net);const rest=b.attributes.position.array.slice();
 return {side:s,group:g,net,time:-1,point:0,kick(z){this.time=0;this.point=z;},tick(dt){if(this.time<0)return;this.time+=dt;const a=b.attributes.position.array,t=this.time,damp=Math.exp(-t*4.2);
  for(let i=0;i<a.length;i+=3){const dx=Math.abs(rest[i]-x),dz=rest[i+2]-this.point;const amplitude=dx/D*Math.exp(-dz*dz*.12)*Math.sin(t*14-dz*.55)*damp*.8;a[i]=rest[i]+s*amplitude;a[i+1]=rest[i+1]+amplitude*.15;}
  b.attributes.position.needsUpdate=true;if(t>1.8){a.set(rest);b.attributes.position.needsUpdate=true;this.time=-1;}}
 };
}
function tree(g,x,z,rng,kind='tree'){
 const trunk=mat(0x796047),green=mat(kind==='pine'?0x265f52:0x36864f),y=.9+rng()*.7;const p=cylinder(g,.14,.25,2*y,trunk,x,y,z,8);
 if(kind==='palm'){for(let i=0;i<7;i++){const a=i*TAU/7;const branch=mesh(g,new T.SphereGeometry(1,10,6),green,x+Math.sin(a)*.68,2*y+.12,z+Math.cos(a)*.68);branch.scale.set(.28,.15,1.28);branch.rotation.y=a;branch.rotation.x=.3;}}
 else if(kind==='pine'){for(let i=0;i<3;i++)cylinder(g,0,1.25-i*.3,1.7,green,x,1.6+i*.68,z,9);}
 else for(let i=0;i<5;i++){const a=i*TAU/5,q=sphere(g,.91,green,x+Math.cos(a)*.58,2*y+.05,z+Math.sin(a)*.58);q.scale.y=1.09;}
}
function mountain(g,x,z,theme,rng){
 const q=mesh(g,new T.DodecahedronGeometry(1,0),mat(theme.kind==='snow'?0xb7d1dd:theme.kind==='lava'?0x493643:0x7c9394),x,2+rng()*4,z);q.scale.set(4+rng()*8,4+rng()*8,4+rng()*7);q.rotation.y=rng()*TAU;
}
function boardTexture(){
 if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=512;c.height=64;const ctx=c.getContext('2d');const grad=ctx.createLinearGradient(0,0,512,64);grad.addColorStop(0,'#102c46');grad.addColorStop(.52,'#234e6a');grad.addColorStop(1,'#102c46');ctx.fillStyle=grad;ctx.fillRect(0,0,512,64);ctx.fillStyle='#e9cf70';ctx.font='900 36px sans-serif';ctx.textAlign='center';ctx.fillText('JAWK  ·  GOALFOOTBALL',256,43);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function stands(root,theme,teams,quality,rng){
 const concrete=mat(theme.kind==='future'?0x24354c:0x849ba4,.84),seat=mat(0x2b506d,.6),rail=mat(0xd2e4ec,.43,.18),gold=mat(0xe5c558),base=mat(0x324d5d);
 const brand=boardTexture();const branded=brand?new T.MeshStandardMaterial({map:brand,color:0xffffff,roughness:.65}):null;
 const symmetric=['grass','night','future','indoor','roof','mountain','forest','sky'].includes(theme.kind),tiers=symmetric?4:2;
 for(const s of [-1,1]){
   for(let j=0;j<tiers;j++){const length=69-j*.7,z=s*(26+j*1.72),y=.35+j*.52;box(root,length,.60,1.65,concrete,0,y,z);box(root,length,.18,1.43,seat,0,y+.42,z);box(root,length,.10,.07,rail,0,y+.72,z+s*.65);}
   if(symmetric){for(const x of [-20,0,20])box(root,2,.14,tiers*1.63,concrete,x,.25+tiers*.38,s*(26+tiers*.65));}
   // stadium boards and low perimeter wall
   box(root,73,.52,.30,base,0,.28,s*23.15);
   box(root,73,.07,.42,gold,0,.57,s*23.15);
   for(let i=0;i<12;i++){let q=box(root,5.6,.43,.09,mat(i%3===0?teams[0].main:i%3===1?0xc4e6f3:teams[1].main,.62),-32.1+i*5.85,.40,s*23);q.receiveShadow=true;if(branded&&i%3===1){let board=mesh(root,new T.PlaneGeometry(5.5,.41),branded,q.position.x,q.position.y,s*22.94);board.rotation.y=s===1?Math.PI:0;}}
 }
 if(symmetric){
  const canopy=mat(theme.kind==='future'?0x283e61:0xc4d7dc,.62,.15),structure=mat(0x3d5d70,.55,.2);
  for(const side of [-1,1]){
   // Architectural cantilever frames, pitched canopy and illuminated edge.
   for(let i=0;i<7;i++){let x=-34+i*11.2,z=side*32.6;cylinder(root,.13,.19,7.1,structure,x,3.55,z,10);tube(root,[[x,6.95,z],[x,7.35,side*30],[x,7.05,side*26]],.11,structure);}
   const cover=box(root,74,.16,6.8,canopy,0,7.12,side*29.4);cover.rotation.x=side*.09;box(root,74,.12,.24,gold,0,6.92,side*26.15);
   for(let i=0;i<12;i++)box(root,3.1,.13,.27,mat(0xfff2cf,.23),-33+i*6,6.76,side*27.3);
  }
 }
  if(symmetric)for(const s of [-1,1]){
   for(let j=0;j<tiers-1;j++){box(root,1.6,.65,34,concrete,s*(39+j*1.65),.4+j*.6,0);box(root,1.3,.2,34,seat,s*(39+j*1.65),.86+j*.6,0);}
 }
 for(const side of [-1,1])for(const z of [-25.8,25.8]){
   cylinder(root,.12,.18,7.5,rail,side*37,3.75,z,8);box(root,1.8,.35,.7,mat(0xffffd7,.25),side*37,7.4,z);
   box(root,1.8,.4,.85,base,side*37,7.64,z);
 }
 // Distinct 3D spectators are instanced, not hundreds of independent meshes.
 const bodies=new T.InstancedMesh(new T.CapsuleGeometry(.18,.36,3,6),mat(0xffffff),640),heads=new T.InstancedMesh(new T.SphereGeometry(.13,7,5),mat(0xffffff),640);
 bodies.frustumCulled=heads.frustumCulled=false;root.add(bodies,heads);
 let count=0;const people=[];
 for(const s of [-1,1])for(let j=0;j<tiers;j++)for(let i=0;i<76;i++){if(rng()<.15)continue;const x=-33+i*.87+(rng()-.5)*.24,z=s*(26+j*1.72),y=.85+j*.52,skin=[0xebbd91,0xc98e61,0x84533a,0xffd2b0][Math.floor(rng()*4)],col=rng()<.7?(s===1?teams[0].main:teams[1].main):[0xf5f6ed,0x224c6b,0xe6b74b,0x607b91][Math.floor(rng()*4)];
  people.push({x,y,z,col,skin,phase:rng()*TAU,scale:.82+rng()*.35});
 }
 for(let i=people.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[people[i],people[j]]=[people[j],people[i]];}
 function update(t,amount=1,max=360){count=Math.min(max,people.length);for(let i=0;i<count;i++){const p=people[i],bob=Math.max(0,Math.sin(t*3+p.phase))*.09*amount;dummy.position.set(p.x,p.y+bob,p.z);dummy.rotation.set(0,0,Math.sin(t*2+p.phase)*.08);dummy.scale.set(p.scale,p.scale,p.scale);dummy.updateMatrix();bodies.setMatrixAt(i,dummy.matrix);bodies.setColorAt(i,CM.set(p.col));dummy.position.y+=.32*p.scale;dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix);heads.setColorAt(i,CM.set(p.skin));}bodies.count=heads.count=count;bodies.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true;bodies.instanceColor.needsUpdate=heads.instanceColor.needsUpdate=true;}
 update(0,1,quality);
 return {update};
}
function scenery(g,theme,rng){
 const kind=theme.kind;
 if(kind==='snow'||kind==='ice'||kind==='mountain'||kind==='lava'){for(let i=0;i<19;i++){let a=i*TAU/19;mountain(g,Math.cos(a)*53,Math.sin(a)*40,theme,rng);}if(kind==='snow')for(let i=0;i<12;i++)tree(g,-34+i*6,-32,rng,'pine');}
 if(kind==='forest'||kind==='dirt'||kind==='grass'){for(let i=0;i<20;i++){let a=i*TAU/20;tree(g,Math.cos(a)*49,Math.sin(a)*38,rng,kind==='forest'?'pine':'tree');}}
 if(kind==='sand'||kind==='beach'||kind==='desert'){const sand=mat(0xc8aa76);box(g,116,.25,86,sand,0,-.30,0);if(kind==='beach'){box(g,140,.05,48,mat(0x287bab,.24,.21),0,-.12,58);for(let i=0;i<14;i++)tree(g,-43+i*6,33+(i%2)*4,rng,'palm');}else for(let i=0;i<14;i++){let a=i*TAU/14;const q=mesh(g,new T.ConeGeometry(4+rng()*3,5+rng()*4,4),mat(0xcaa26b),Math.cos(a)*52,2,Math.sin(a)*37);q.rotation.y=rng();}}
 if(kind==='roof'||kind==='night'||kind==='future'||kind==='dirt'){
  for(let i=0;i<28;i++){const a=i*TAU/28,x=cos(a)*55,z=sin(a)*44,h=(kind==='dirt'?2:5)+rng()*8;const m=mat(kind==='future'?0x27375f:0x5d7283);box(g,3+rng()*4,h,2.5+rng()*4,m,x,h/2-.2,z);if(kind==='future'||kind==='night')for(let j=0;j<3;j++)box(g,1.7,.16,3.0,mat(j%2?0x51e9f1:0xcbb2ff,.5),x,j*h/4+1,z);}
 }
 if(kind==='indoor'){for(const s of [-1,1])box(g,82,8,.4,mat(0x537381),0,4,s*35);for(let j=-3;j<=3;j++)box(g,.32,.27,67,mat(0xb7cbd1),j*10,11,0);}
 if(kind==='sky'){for(let j=0;j<20;j++){const a=j*TAU/20,cloud=sphere(g,3+rng()*2,mat(0xf6f9fc),cos(a)*55,-2+rng()*2,sin(a)*40);cloud.scale.set(1.8,.55,1);}}
}
const COS=Math.cos;function cos(a){return COS(a);}function sin(a){return Math.sin(a);}
function mergeStatic(group){
 group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),batches=new Map(),remove=[];
 group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material))return;const m=o.material,key=[m.color?.getHex(),m.roughness,m.metalness,m.transparent,m.opacity,m.map?.uuid].join(':');let bag=batches.get(key);if(!bag){bag={m,parts:[]};batches.set(key,bag);}const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));bag.parts.push(g);remove.push(o);});
 for(const o of remove){o.parent.remove(o);o.geometry.dispose();}
 for(const {m,parts} of batches.values()){const g=mergeGeometries(parts,false);parts.forEach(q=>q.dispose());if(!g)continue;const q=new T.Mesh(g,m);q.receiveShadow=true;group.add(q);}
}
function turf(root,theme,rng){
 if(!['grass','forest','mountain','night','sky'].includes(theme.kind))return null;
 const verts=new Float32Array([-.016,0,0,.016,0,0,0,.19,.016,0,0,-.016,0,0,.016,.020,.16,0]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(verts,3));g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({color:theme.accent,side:T.DoubleSide,roughness:.95});const u={value:0};m.onBeforeCompile=sh=>{sh.uniforms.windTime=u;sh.vertexShader='uniform float windTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=position.y*position.y*sin(windTime*2.8+instanceMatrix[3].x*.7+instanceMatrix[3].z*.4)*1.1;');};
 const n=900,mesh=new T.InstancedMesh(g,m,n);root.add(mesh);mesh.frustumCulled=false;
 for(let i=0;i<n;i++){const side=i%2?1:-1,x=(rng()-.5)*69,z=side*(F.halfZ-.22+rng()*.65);dummy.position.set(x,.01,z);dummy.rotation.set(0,rng()*TAU,0);dummy.scale.set(.65+rng(),.32+rng()*.45,.7+rng()*.5);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;return{mesh,u};
}
export function makeStadium(scene,id,teams,quality=0){
 const theme=STADIUMS[id]||STADIUMS[0],rng=randomSeed(id*1971+520),root=new T.Group();root.name=theme.name;scene.add(root);
 const ground=makePitch(theme,rng);root.add(ground);const staticRoot=new T.Group();root.add(staticRoot);marking(staticRoot,theme.kind==='snow'||theme.kind==='ice'?0x245e89:0xf5f4dd);
 const borders=mat(theme.kind==='snow'?0xdde6eb:theme.kind==='future'?0x26394e:0x466d4f);
 box(staticRoot,83,.15,57,borders,0,-.12,0); // pitch sits above surrounding deck
 const goals=[makeGoal(-1,root),makeGoal(1,root)],crowd=stands(staticRoot,theme,teams,CFG.graphics[quality].crowd,rng);scenery(staticRoot,theme,rng);mergeStatic(staticRoot);const blades=turf(root,theme,rng);
 const flagGeom=new T.PlaneGeometry(.74,.45,8,5),flags=[];
 for(const s of [-1,1])for(const side of [-1,1]){
  const x=s*(F.halfX-.18),z=side*(F.halfZ-.18);cylinder(root,.037,.037,1.5,mat(0xf9f4d5),x,.75,z,8);
  const flag=mesh(root,flagGeom.clone(),new T.MeshStandardMaterial({color:s===1?teams[0].main:teams[1].main,side:T.DoubleSide,roughness:.8}),x+side*.37,1.32,z);flag.rotation.y=side*Math.PI/2;flags.push(flag);
 }
 const puddles=[];for(let i=0;i<14;i++){const q=mesh(root,new T.CircleGeometry(.8+rng()*1.3,20).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x8cb6c7,transparent:true,opacity:0,roughness:.18,metalness:.25,depthWrite:false}),-30+rng()*60,.044,-18+rng()*36);q.scale.set(1.3,1,1);puddles.push(q);}
 let last=0,wet=0;
 return {root,theme,goals,ground,update(t,dt,weather,q,scoreEvent){
  if(blades){blades.u.value=t;blades.mesh.count=q?Math.min(900,300+q*200):0;}wet=wire(wet,['rain','downpour','mud','storm','hail'].includes(weather.id)?1:0,dt*.12);ground.material.roughness=.92-.3*wet;puddles.forEach(p=>p.material.opacity=wet*.22);
  for(const f of flags){const a=f.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,.085*Math.sin(t*5+a.getX(i)*7)*(a.getX(i)+.38));a.needsUpdate=true;}
  for(const g of goals)g.tick(dt);if(t-last>.10){last=t;crowd.update(t,scoreEvent?2:1,CFG.graphics[q].crowd);}
 },goal(team,z){goals[team===0?1:0].kick(z);},dispose(){scene.remove(root);root.traverse(o=>{if(o.isMesh||o.isLineSegments){o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();}});}};
}
function wire(a,b,k){return a+(b-a)*clamp(k,0,1);}
