import * as T from '../lib/three.module.js';
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.03});
const skin=new T.MeshStandardMaterial({color:0x253044,roughness:.62});
let GEOMETRY;
function ballGeometry(){
 if(GEOMETRY)return GEOMETRY;
 // Truncated icosahedron, 12 pentagonal + 20 hexagonal physical curved panels,
 // separated by fine recessed seams over a dark spherical carcass.
 const ico=new T.IcosahedronGeometry(1,0),a=ico.attributes.position,vs=[],faces=[],map=new Map();
 function key(v){return [v.x,v.y,v.z].map(n=>Math.round(n*1e5)).join(':');}
 for(let i=0;i<a.count;i+=3){const face=[];for(let j=0;j<3;j++){const v=new T.Vector3().fromBufferAttribute(a,i+j),k=key(v);if(!map.has(k)){map.set(k,vs.length);vs.push(v);}face.push(map.get(k));}faces.push(face);}
 const edges=vs.map(()=>new Set());for(const [a,b,c] of faces){edges[a].add(b);edges[a].add(c);edges[b].add(a);edges[b].add(c);edges[c].add(a);edges[c].add(b);}
 function p(i,j){return vs[i].clone().lerp(vs[j],1/3).normalize();}
 const panels=[];
 for(let i=0;i<vs.length;i++){const N=vs[i],ref=new T.Vector3(0,1,0).cross(N).normalize();if(ref.length()<.1)ref.set(1,0,0);const side=N.clone().cross(ref);const pts=[...edges[i]].map(j=>p(i,j)).sort((a,b)=>Math.atan2(a.dot(side),a.dot(ref))-Math.atan2(b.dot(side),b.dot(ref)));panels.push({pts,color:0x18334d});}
 for(const [a,b,c] of faces)panels.push({pts:[p(a,b),p(b,a),p(b,c),p(c,b),p(c,a),p(a,c)],color:0xf8f4e7});
 const positions=[],normals=[],colors=[],indices=[];let k=0;
 for(const {pts,color} of panels){
  const mid=pts.reduce((v,p)=>v.add(p),new T.Vector3()).normalize(),C=new T.Color(color);
  const center=mid.clone().multiplyScalar(1.008);
  const oriented=pts.slice();if(oriented[0].clone().sub(mid).cross(oriented[1].clone().sub(mid)).dot(mid)<0)oriented.reverse();
  function point(v,l){const p=v.clone().lerp(mid,l).normalize().multiplyScalar(1.008);positions.push(p.x,p.y,p.z);const n=p.clone().normalize();normals.push(n.x,n.y,n.z);colors.push(C.r,C.g,C.b);}
  point(center,0);
  for(let j=0;j<oriented.length;j++){
   const q=oriented[j],z=oriented[(j+1)%oriented.length];point(q,.045);point(q.clone().lerp(z,.5),.045);
  }
  for(let j=0;j<oriented.length*2;j++)indices.push(k,k+1+j,k+1+(j+1)%(oriented.length*2));
  k+=1+oriented.length*2;
 }
 ico.dispose();const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeBoundingSphere();GEOMETRY=g;return g;
}
export function makeBall(radius=.32){const g=new T.Group(),shell=new T.Mesh(new T.SphereGeometry(.987,24,18),skin),panels=new T.Mesh(ballGeometry(),material);shell.castShadow=panels.castShadow=true;g.add(shell,panels);g.scale.setScalar(radius);return g;}
