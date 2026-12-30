// Smooth union of a tailored shirt and its sleeves, plus connected shorts.
// Marching tetrahedral surface sampled once per body type, no detached spheres.
import * as T from '../lib/three.module.js';
const mix=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v)),cache=new Map();
function smin(a,b,k){let h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);}
function tube(x,y,z,a,b,rx,rz){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],l=dx*dx+dy*dy+dz*dz,t=clamp((px*dx+py*dy+pz*dz)/l);
 const xx=px-t*dx,yy=py-t*dy,zz=pz-t*dz;
 return(Math.sqrt((xx*xx+yy*yy)/(rx*rx)+zz*zz/(rz*rz))-1)*Math.min(rx,rz);
}
function profile(y,rows){
 if(y<=rows[0][0])return rows[0];if(y>=rows.at(-1)[0])return rows.at(-1);
 for(let i=1;i<rows.length;i++)if(y<=rows[i][0]){
  const a=rows[i-1],b=rows[i],prev=rows[Math.max(0,i-2)],next=rows[Math.min(rows.length-1,i+1)],span=b[0]-a[0],u=(y-a[0])/span,u2=u*u,u3=u2*u;
  const val=k=>{let av=a[k]||0,bv=b[k]||0,m0=(bv-(prev[k]||0))/(b[0]-prev[0]||span)*span,m1=((next[k]||0)-av)/(next[0]-a[0]||span)*span;return(2*u3-3*u2+1)*av+(u3-2*u2+u)*m0+(-2*u3+3*u2)*bv+(u3-u2)*m1;};return[y,val(1),val(2),val(3)];
 }
 return rows.at(-1);
}
function shirtField(B,x,y,z){
 const rows=[[-.056,.211*B.hip,.136*B.d,0],[.08,.205*B.hip*(B.waist||1),.142*B.d+(B.belly||0),.013+(B.belly||0)*.65],[.24,.219*B.w*(1+((B.waist||1)-1)*.45),.153*B.d+(B.belly||0)*.38,.005],[.39,.255*B.w,.169*B.d,.012],[.51,.278*B.w,.149*B.d,.004],[.56,.247*B.w,.128*B.d,0],[.63,.157*B.w,.110,0],[.666,.111*B.neck,.100,0]];
 const r=profile(y,rows),s=(Math.sqrt((x/r[1])**2+((z-r[3])/r[2])**2)-1)*Math.min(r[1],r[2]);let body=-smin(-s,smin(y+.055,.666-y,.018),.018);
 const ax=Math.abs(x),sh=.272*B.w,rad=.100*B.muscle;
 let sleeve=tube(ax,y,z,[sh-.047,.524,0],[sh+.041,.390,0],rad,rad*.99);sleeve=Math.max(sleeve,.365-y);
 let sdf=smin(body,sleeve,.052);const neckHole=(.105*B.neck-Math.hypot(x,z*.98));sdf=Math.max(sdf,Math.min(neckHole,y-.620));
 return sdf+.0022*Math.sin(y*29+x*27)*Math.sin(z*21+x*17);
}
// Solve the same shirt surface used by the mesh for small embroidered details.
export function shirtDepth(body,x,y,side){
 let lo=0,hi=.36;
 for(let i=0;i<10;i++){
  const mid=(lo+hi)/2;
  if(shirtField(body,x,y,side*mid)>0)hi=mid;else lo=mid;
 }
 return side*(hi+.003);
}
function shortsField(B,x,y,z){
 const ax=Math.abs(x),hip=.169*B.hip;const rows=[[-.12,.232*B.hip,.150*B.d,0],[-.04,.239*B.hip,.151*B.d,0],[.028,.206*B.hip,.141*B.d,0]];
 const r=profile(y,rows),pel=(Math.sqrt((x/r[1])**2+(z/r[2])**2)-1)*Math.min(r[1],r[2]),body=Math.max(pel,Math.max(-.125-y,y-.028));
 let leg=tube(ax,y,z,[hip,-.065,0],[hip,-.278,.005],.131*B.hip,.137*B.d);leg=Math.max(leg,-.343-y,y-.018);
 return smin(body,leg,.050)+.0028*Math.sin((y+x)*33)*Math.sin(z*27-x*20);
}
function surface(B,kind,lod=0){
 const key=kind+':'+lod+':'+JSON.stringify(B);if(cache.has(key))return cache.get(key);
 const field=kind==='shirt'?shirtField:shortsField,bounds=kind==='shirt'?[-.59,.59,-.08,.70,-.34,.34]:[-.47,.47,-.37,.06,-.29,.29],step=lod?.030:.020;
 const [x0,x1,y0,y1,z0,z1]=bounds,nx=Math.ceil((x1-x0)/step),ny=Math.ceil((y1-y0)/step),nz=Math.ceil((z1-z0)/step),dx=(x1-x0)/nx,dy=(y1-y0)/ny,dz=(z1-z0)/nz,N=(nx+1)*(ny+1)*(nz+1),vals=new Float32Array(N);
 const ix=(x,y,z)=>(z*(ny+1)+y)*(nx+1)+x;
 for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)vals[ix(x,y,z)]=field(B,x0+x*dx,y0+y*dy,z0+z*dz);
 const offsets=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],tetra=[[0,5,1,7],[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7]],ps=[],ns=[],idx=[],edges=new Map();
 const point=(a,b,va,vb,ia,ib)=>{let k=ia<ib?ia*N+ib:ib*N+ia;if(edges.has(k))return edges.get(k);let u=va/(va-vb),x=mix(a[0],b[0],u),y=mix(a[1],b[1],u),z=mix(a[2],b[2],u),e=.0018;const n=new T.Vector3(field(B,x+e,y,z)-field(B,x-e,y,z),field(B,x,y+e,z)-field(B,x,y-e,z),field(B,x,y,z+e)-field(B,x,y,z-e)).normalize();const i=ps.length/3;ps.push(x,y,z);ns.push(n.x,n.y,n.z);edges.set(k,i);return i;};
 const tri=(a,b,c)=>{const p=new T.Vector3(ps[b*3]-ps[a*3],ps[b*3+1]-ps[a*3+1],ps[b*3+2]-ps[a*3+2]),q=new T.Vector3(ps[c*3]-ps[a*3],ps[c*3+1]-ps[a*3+1],ps[c*3+2]-ps[a*3+2]);if(p.cross(q).dot(new T.Vector3(ns[a*3],ns[a*3+1],ns[a*3+2]))<0)idx.push(a,c,b);else idx.push(a,b,c);};
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const ids=offsets.map(([a,b,c])=>ix(x+a,y+b,z+c)),v=ids.map(i=>vals[i]);if(v.every(x=>x>=0)||v.every(x=>x<0))continue;const p=offsets.map(([a,b,c])=>[x0+(x+a)*dx,y0+(y+b)*dy,z0+(z+c)*dz]);
  const cross=(a,b)=>point(p[a],p[b],v[a],v[b],ids[a],ids[b]);
  for(const tet of tetra){let inside=tet.filter(i=>v[i]<0),out=tet.filter(i=>v[i]>=0);if(!inside.length||!out.length)continue;if(inside.length===1)tri(...out.map(i=>cross(inside[0],i)));else if(out.length===1)tri(...inside.map(i=>cross(i,out[0])));else{const a=cross(inside[0],out[0]),b=cross(inside[0],out[1]),c=cross(inside[1],out[0]),d=cross(inside[1],out[1]);tri(a,b,c);tri(b,d,c);}}
 }
 const data={ps:new Float32Array(ps),ns:new Float32Array(ns),idx:new Uint16Array(idx)};cache.set(key,data);return data;
}
export function garment(B,kind,s,pel,color,trim,lod=0){
 const d=surface(B,kind,lod),pos=d.ps.slice(),c=new Float32Array(pos.length),uv=new Float32Array(pos.length/3*2),main=new T.Color(color),accent=new T.Color(trim),col=new T.Color();
 for(let j=0;j<pos.length;j+=3){let x=pos[j],y=pos[j+1],z=pos[j+2];pos[j]*=s;pos[j+1]=y*s+pel;pos[j+2]*=s;
  let stripe=kind==='shirt'?(Math.abs(x)>.28*B.w&&y<.401&&y>.365)||(Math.abs(x)<.137*B.neck&&y>.615+Math.abs(x)*.28):y<-.317||Math.abs(x)>.288*B.hip;
  let v=kind==='shirt'&&Math.abs(x)<.145*B.neck&&y>.61?clamp((y-.61-Math.abs(x)*.28)/.025):stripe?1:0;col.copy(main).lerp(accent,v).multiplyScalar(.93+.06*Math.sin(y*4)+.025*Math.sin(x*46+z*21));col.toArray(c,j);uv[j/3*2]=0;uv[j/3*2+1]=.85;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(d.ns,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(d.idx,1));return g;
}
