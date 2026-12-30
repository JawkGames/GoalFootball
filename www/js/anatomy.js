import * as T from '../lib/three.module.js';
import {ANATOMY} from './anatomy-data.js';
import {Sculpt,pi,tau,cos,sin,clamp} from './sculpt.js';
const dec=(v,signed)=>{const a=Uint8Array.from(atob(v),c=>c.charCodeAt(0));return signed?new Int16Array(a.buffer):new Uint16Array(a.buffer);};
const hi=dec(ANATOMY.headIndices,false),hp=ANATOMY.heads.map(h=>dec(h.p,true)),hand=dec(ANATOMY.hand,true),handIndex=dec(ANATOMY.handIndices,false);
const G=x=>Math.exp(-x*x);
const color=new T.Color(),skinMix=new T.Color(),hairMix=new T.Color(),blend=new T.Color();
const tint=(c,f)=>new T.Color(c).multiplyScalar(f).getHex();
function geometry(pos,index,colors,finish=-1,grain=.25){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(new T.Uint16BufferAttribute(index,1));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const uv=new Float32Array(pos.length/3*2);for(let i=0;i<uv.length;i+=2){uv[i]=finish;uv[i+1]=grain;}g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function anatomicalHead(look,cy,s){
 const i=look.head%6,n=hp[i].length/3,original=hp[i],p=new Float32Array(original.length),cs=new Float32Array(original.length);
 const skin=new T.Color(look.skin),hair=new T.Color(look.hair),lip=new T.Color(look.skin).lerp(new T.Color(0x9b4d4b),.33);
 // Minor per-person asymmetric shape variations keep the demographic palette
 // independent of the head topology; no connection to athletic stats.
 const scaleX=[1.00,.89,.96,1.10,1.16,1.055][i]+((look.seed%7)-3)*.018,scaleY=[1.00,1.10,1.045,1.01,.91,.94][i]+((look.seed%5)-2)*.012,scaleZ=[1,.94,1.04,1.06,1.11,.99][i];
 for(let j=0;j<n;j++){
  let x=original[j*3]/30000,y=original[j*3+1]/30000-.105,z=original[j*3+2]/30000;
  // Slightly oversized film-stylized nose and cheeks without floating facial pieces.
  z+=G(x/.053)*G((y+.012)/.06)*((look.seed%5)-2)*.009;
  x*=1+(i===4?.13:i===1?-.08:.01)*G((y+.058)/.08);
  // Fold the open scan boundary into the neck, preserving the chin in front.
  if(y<-.095){
   const rear=1-smooth((z-.035)/.10),f=smooth((-.095-y)/.109)*rear;
   const size=Math.max(1,Math.hypot(x/.078,(z+.012)/.073));
   x*=1-f+f/size;z=(z+.012)*(1-f+f/size)-.012;
  }
  x*=scaleX;y*=scaleY;p[j*3]=x*s;p[j*3+1]=cy+y*s;p[j*3+2]=z*s*scaleZ;
  const front=clamp((z-.065)/.095),mouth=G(x/.073)*G((y+.038)/.027)*front;
  color.copy(skin).lerp(lip,mouth*.58);if(look.fantasy==='ninja'&&y<.015&&y>-.19&&z>.01)color.lerp(new T.Color(0x141d2b),.93);
  const flush=G((Math.abs(x)-.125)/.038)*G((y+.022)/.065)*front;color.lerp(skinMix.set(0xbd685b),flush*.15);
  if(look.beard){const chin=smooth((-.025-y)/.08),jaw=smooth((Math.abs(x)-.08)/.06)*G((y+.055)/.085),stache=G(x/.07)*G((y+.031)/.013);
   const weight=clamp((chin*.78+jaw*.34+stache*.37)*front*(look.beard===2?.96:.60));const fleck=.9+.10*Math.sin(j*2.399);hairMix.copy(hair).lerp(skin,.18);color.lerp(hairMix,weight*fleck);}
  color.multiplyScalar(.94+.06*smooth((y+.24)/.48));color.toArray(cs,j*3);
 }
 const body=geometry(p,hi,cs);
 // Fitted scalp overlay derived from exact face mesh normals and topology.
 const norm=body.attributes.normal,scalpP=new Float32Array(p.length),scalpC=new Float32Array(cs.length),indices=[];
 const style=look.hairstyle%12,shaved=style===0||style===7,curl=style===3||style===6||style===11;
 const thick=(shaved?.006:curl?.029:.019)*s;
 function above(j){const x=p[j*3]/s,y=(p[j*3+1]-cy)/s,z=p[j*3+2]/s,front=clamp((z+.045)/.18);
  return y>.015+.205*front+(style===7?.022:0)+.012*Math.cos(x*15+look.seed)&&!(Math.abs(x)>.177&&y<.074);}
 for(let j=0;j<n;j++){const q=j*3,extra=thick*(1+.32*G((p[q+1]-cy-.20*s)/(.09*s)));
  scalpP[q]=p[q]+norm.getX(j)*extra;scalpP[q+1]=p[q+1]+norm.getY(j)*extra;scalpP[q+2]=p[q+2]+norm.getZ(j)*extra;
  color.copy(hair).multiplyScalar(.87+.18*clamp((p[q+1]-cy)/(.22*s))+.035*sin(j*.38));color.toArray(scalpC,q);}
 for(let j=0;j<hi.length;j+=3){const a=hi[j],b=hi[j+1],c=hi[j+2];if(Number(above(a))+Number(above(b))+Number(above(c))>=2)indices.push(a,b,c);}
 let scalp=null;if(style!==0&&indices.length){const used=new Map(),p2=[],c2=[],i2=[];for(const k of indices){if(!used.has(k)){used.set(k,p2.length/3);p2.push(...scalpP.slice(k*3,k*3+3));c2.push(...scalpC.slice(k*3,k*3+3));}i2.push(used.get(k));}scalp=geometry(p2,i2,c2,.24,.54);}
 // Accents: eyebrows fit actual forehead by a local surface query.
 const acc=new Sculpt();
 function frontZ(x,y,fallback){let z=-Infinity,best=Infinity;for(let j=0;j<n;j++){const q=j*3,d=Math.hypot((p[q]-x)*1.1,p[q+1]-y);if(d<.035*s&&p[q+2]>.09*s){if(d<best+.003*s){best=Math.min(best,d);z=Math.max(z,p[q+2]);}}}return Number.isFinite(z)?z:fallback;}
 for(const e of ANATOMY.heads[i].eyes){
  const [x,y,z,rx,ry,rz]=e,ex=x*s*scaleX,ey=cy+(y-.105)*s*scaleY,ez=z*s*scaleZ,side=Math.sign(ex);
  // Original eyeball socket and center from same CC0 topology, smooth glassy eyes.
  acc.stud(0xeee9e2,ex,ey,ez,rx*s*1.025,ry*s*1.025,rz*s*1.025*scaleZ,{n:22,m:14,finish:.24});
  const iz=ez+rz*s*.96*scaleZ,iris=[0x62432e,0x407081,0x435e4c,0x5f4936][look.seed%4];
  acc.stud(iris,ex,ey,iz,.0125*s,.014*s,.006*s,{n:14,m:10,finish:.38});
  acc.stud(0x111621,ex,ey,iz+.004*s,.0063*s,.0078*s,.003*s,{n:12,m:7,finish:.55});
  acc.stud(0xfffbeb,ex-.0035*s,ey+.005*s,iz+.007*s,.0028*s,.003*s,.002*s,{n:8,m:5,finish:.8});
  const browY=ey+.040*s,pts=Array.from({length:8},(_,k)=>{const u=k/7,xx=ex+(u-.5)*.085*s,yy=browY+Math.sin(u*pi)*.011*s+(u-.5)*side*(i===4?.015:.004)*s;return[xx,yy,frontZ(xx,yy,ez+.01*s)+.005*s,.009*s*Math.sin(pi*u)*.9+.001*s];});
  acc.sweep(tint(look.hair,.96),pts,{n:9,steps:14,axis:[0,0,1],finish:.1,grain:.4});
 }
 if(look.beard===2){
  for(const side of [-1,1]){const pts=Array.from({length:8},(_,j)=>{const u=j/7,xx=side*(.012+.052*u)*s,yy=cy+(-.022-.016*u)*s,z=frontZ(xx,yy,.19*s);return[xx,yy,z+.003*s,.004*s+Math.sin(pi*u)*.009*s];});acc.sweep(tint(look.hair,.86),pts,{n:9,steps:14,axis:[0,0,1],finish:.05,grain:.60});}
 }
 if(!shaved){
  if(curl){
   for(let j=0;j<24;j++){const a=j*2.399963,r=Math.sqrt((j+.5)/25)*.94,x=cos(a)*.169*s*r,z=sin(a)*.174*s*r, y=cy+.268*s*Math.sqrt(Math.max(.2,1-r*r))+.02*s;
    acc.sweep(j%6?look.hair:tint(look.hair,1.25),[[x-.017*s,y,z,.011*s],[x-.024*s,y+.035*s,z+.010*s,.025*s],[x+.014*s,y+.045*s,z+.024*s,.029*s],[x+.033*s,y+.014*s,z-.005*s,.019*s],[x+.012*s,y-.006*s,z-.021*s,.006*s]],{n:10,steps:9,axis:[0,0,1],finish:.27,grain:.4});}
  }else if(style===11){
   for(let j=0;j<10;j++){const a=j*tau/10,x=sin(a)*.17*s,z=cos(a)*.16*s;acc.sweep(look.hair,[[x*.1,cy+.310*s,z*.1,.012*s],[x*.45,cy+.269*s,z*.6,.025*s],[x*.85,cy+.20*s,z*.9,.024*s],[x,cy+.12*s,z,.016*s]],{n:10,steps:13,axis:[1,0,0],finish:.3,grain:.45});}
  }else if(style!==1){
   const sign=[2,4,8,10].includes(style)?1:-1,high=[4,9,10].includes(style)?.045:.023;
   for(let j=0;j<7;j++){const x=(j-3)*.037*s,z=.168*s*(1-.08*Math.abs(j-3)),y=cy+(.265+high-.015*Math.abs(j-3))*s;
    acc.sweep(j%4?look.hair:tint(look.hair,1.14),[[x,cy+.205*s,z,.004*s,.004*s],[x+sign*.012*s,cy+.258*s,z*.78,.029*s,.022*s],[x+sign*.036*s,y,z*.32,.039*s,.026*s],[x+sign*.058*s,y-.026*s,-.084*s,.029*s,.025*s],[x+sign*.034*s,cy+.168*s,-.159*s,.003*s,.003*s]],{n:12,steps:14,axis:[0,0,1],shape:.84,finish:.34,grain:.34});}
  }
 }
 return [body,...(scalp?[scalp]:[]),acc.geo(false)];
}
function smooth(v){v=clamp(v);return v*v*(3-2*v);}
export function anatomicalHand(look,wr,side,s,gloved=false,gloveColor=0x23527f){
 const n=hand.length/3,p=new Float32Array(hand.length),c=new Float32Array(hand.length),skin=new T.Color(gloved?gloveColor:look.skin),dark=new T.Color(gloved?0x102f52:tint(look.skin,.93));
 for(let i=0;i<n;i++){const j=i*3,x=hand[j]/30000,y=hand[j+1]/30000,z=hand[j+2]/30000;p[j]=wr.x+side*(x-.045)*s*1.2;p[j+1]=wr.y+y*s*1.15;p[j+2]=wr.z+z*s*1.13;color.copy(skin).lerp(dark,clamp((-y-.1)*2));color.toArray(c,j);}
 const idx=side>0?handIndex:handIndex.slice();if(side<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
 return geometry(p,idx,c,gloved?.38:-1,gloved?.42:.24);
}
