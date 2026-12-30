import * as T from '../lib/three.module.js';
// Indexed spatial clustering with material/skin segmentation. Preserve seam
// and bone boundaries; average positions, normals, and blend weights.
export function compactSkinned(g,step=.035){
 const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,u=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,keys=new Map(),info=[],map=new Uint32Array(p.count);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),mat=u.getX(i),a=si.getX(i),b=si.getY(i),r=c.getX(i),gr=c.getY(i),bl=c.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
  // Cluster only within the same color family and skin influence to keep
  // eyes, digits, textile stripes and different bones from collapsing together.
  const unit=(y>1.7||y<.23)?step*.77:step;
  const key=[Math.round(x/unit),Math.round(y/unit),Math.round(z/unit),Math.round(nx*2),Math.round(ny*2),Math.round(nz*2),Math.round(r*8),Math.round(gr*8),Math.round(bl*8),Math.round(mat*6),a,b].join(':');let k=keys.get(key);if(k===undefined){k=info.length;keys.set(key,k);info.push({x:0,y:0,z:0,nx:0,ny:0,nz:0,r:0,g:0,b:0,u:mat,v:u.getY(i),i:a,j:b,w:0,count:0});}const q=info[k];q.x+=x;q.y+=y;q.z+=z;q.nx+=nx;q.ny+=ny;q.nz+=nz;q.r+=r;q.g+=gr;q.b+=bl;q.w+=sw.getX(i);q.count++;map[i]=k;
 }
 const pos=[],norm=[],col=[],uv=[],indices=[],weights=[],triangles=[],seen=new Set();
 for(const q of info){const d=q.count,l=Math.hypot(q.nx,q.ny,q.nz)||1;pos.push(q.x/d,q.y/d,q.z/d);norm.push(q.nx/l,q.ny/l,q.nz/l);col.push(q.r/d,q.g/d,q.b/d);uv.push(q.u,q.v);indices.push(q.i,q.j,0,0);weights.push(q.w/d,1-q.w/d,0,0);}
 const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const a=map[ix[i]],b=map[ix[i+1]],c=map[ix[i+2]];if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join(':');if(seen.has(k))continue;seen.add(k);triangles.push(a,b,c);}
 const out=new T.BufferGeometry();for(const [key,array,size] of [['position',pos,3],['normal',norm,3],['color',col,3],['uv',uv,2],['skinWeight',weights,4]])out.setAttribute(key,new T.Float32BufferAttribute(array,size));out.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));out.setIndex(triangles);out.computeBoundingBox();out.computeBoundingSphere();return out;
}
