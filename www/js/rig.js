// Original skinned football athletes. Shared anatomical skeleton, continuous
// cloth/skin around elbows and knees, sculpted face/hair, real 3D equipment.
import * as T from '../lib/three.module.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {compactSkinned} from './lod.js';
import {garment,shirtDepth} from './garment.js';
import {anatomicalHead,anatomicalHand} from './anatomy.js';
import {Sculpt,studioMaterial,contact,sin,cos,pi,tau,V,mix,clamp,sides} from './sculpt.js';
const G=x=>Math.exp(-x*x);
const C=new T.Color();const tint=(c,s)=>C.set(c).multiplyScalar(s).getHex();
const SKIN={finish:-1,grain:.24},CLOTH={finish:0,grain:.86},LEATHER={finish:.53,grain:.45};
const BODY=[
 {w:.83,d:.86,muscle:.78,hip:.83,neck:.87,waist:.90,belly:0},
 {w:1.0,d:1.0,muscle:1.0,hip:1.0,neck:1.0,waist:1,belly:0},
 {w:.91,d:.93,muscle:.89,hip:.91,neck:.94,waist:.88,belly:0},
 {w:1.16,d:1.30,muscle:1.17,hip:1.26,neck:1.12,waist:1.25,belly:.058},
 {w:1.31,d:1.12,muscle:1.32,hip:1.05,neck:1.18,waist:.93,belly:0}
];
const row=(y,w,d,z=0,x=0,shade=1)=>[y,w,d,z,x,shade];
function smooth(v){v=clamp(v);return v*v*(3-2*v);}
const sharedMaterial=studioMaterial();
const anatomyMaterial=sharedMaterial;
function weightSpec(a,b,t){return [a,b,smooth(t)];}
function addSkin(part,geo,weights){
 const n=geo.attributes.position.count,indices=new Uint16Array(n*4),values=new Float32Array(n*4),p=geo.attributes.position;
 for(let i=0;i<n;i++){const w=typeof weights==='function'?weights(p.getX(i),p.getY(i),p.getZ(i)):weights;indices[i*4]=w[0];indices[i*4+1]=w[1]??w[0];values[i*4]=1-(w[2]||0);values[i*4+1]=w[2]||0;}
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(values,4));part.push(geo);
}
const PARTS=new Map();const MAX_MODELS=36;
function pruneModels(){while(PARTS.size>MAX_MODELS){const item=[...PARTS].find(([k,v])=>v.refs===0);if(!item)break;PARTS.delete(item[0]);item[1].g.dispose();}}
function shoe(b,x,y,z,w,d,main,trim,variant=0){
 // Anatomical last, full rounded toe box, raised sole and heel, studs.
 const zz=z;const bootHigh=variant>=3?.045:0;const front=variant===2?.012:0;
 const rows=[row(y-.020,w*.84,d*.88,zz+.065,x,.74),row(y,w,d,zz+.065,x,.93),row(y+.025,w*1.02,d*1.015,zz+.065,x,1),row(y+.04,w*.97,d*.98,zz+.065,x,.86)];
 b.loft(0x202638,rows,{n:24,steps:8,shape:.77,finish:.42,grain:.3});
 b.loft(main,[row(y+.04,w,d,zz+.065,x,.85),row(y+.075,w*.99,d,zz+.067,x),row(y+.125,w*.86,d*.83,zz+.043,x,1.04),row(y+.19,w*.77,d*.54,zz-.032,x,1),row(y+.23,w*.65,d*.41,zz-.043,x,.88),row(y+.247+bootHigh,w*.58,d*.38,zz-.044,x,.76)],{n:26,steps:13,shape:.76,...LEATHER});
 b.loft(trim,[row(y+.02,w*1.01,d*.99,zz+.065,x),row(y+.039,w*.98,d*.96,zz+.065,x)],{n:24,steps:3,shape:.76,finish:.6});
 for(let i=0;i<4;i++){const zz2=zz+.016+i*.035;b.line(0xdce8e9,.008,[[x-w*.48,y+.162-i*.009,zz2],[x,y+.171-i*.009,zz2+.016],[x+w*.48,y+.159-i*.009,zz2]],{n:7,steps:6,finish:.15});}
 for(let side of sides)for(let i=0;i<3;i++)b.stud(trim,x+side*w*.65,y-.028,zz-.09+i*.073,.023,.027,.027,{n:9,m:5,finish:.55});
 // angled side panel is a material stripe, not a brand logo
 if(variant>=3){b.loft(trim,[row(y+.20,w*.70,d*.46,zz-.04,x),row(y+.226+bootHigh,w*.64,d*.39,zz-.04,x)],{...LEATHER,n:22,steps:3});b.stud(trim,x,y+.235,zz-.117,.032,.044,.014,{n:12,m:7,finish:.55});}
 for(let side of sides)b.line(trim,.010,[[x+side*w*.96,y+.081,zz-.07],[x+side*w*.93,y+.12,zz+.025],[x+side*w*.84,y+.08,zz+.105]],{steps:8,n:7,finish:.38});
}
function palette(athlete,team,gear={}){
 const keeper=athlete.role==='KL',turk=team.id==='TR';
 const home=keeper?(turk&&athlete.number===12?0xe2aa39:0x147b7d):team.main;
 return {shirt:gear.shirtColor??home,shorts:gear.shortsColor??(keeper?0x233e57:team.secondary),trim:keeper?0xe2d9bb:team.secondary,socks:home,shoe:gear.bootColor??(athlete.number%3===0?0xeae9e2:athlete.number%3===1?0x1b2734:0xc02c3f),sole:0x26313a};
}
function skeleton(look){
 const scale=look.height,body=BODY[look.body]||BODY[1],k={scale,body,hip:.169*body.hip*scale,shoulder:.272*body.w*scale,upper:.337*scale,lower:.302*scale,thigh:.43*scale,shin:.402*scale,pelvis:1.03*scale,spine:.27*scale,chest:.29*scale,neck:.132*scale,headCenter:1.928*scale};
 const bones=[],names={},b=(name,x,y,z,parent=null)=>{const q=new T.Bone();q.name=name;q.position.set(x,y,z);if(parent)parent.add(q);names[name]=bones.length;bones.push(q);return q;};
 const root=b('pelvis',0,k.pelvis,0),spine=b('spine',0,k.spine,0,root),chest=b('chest',0,k.chest,0,spine),neck=b('neck',0,k.neck,0,chest),head=b('head',0,.15*scale,0,neck);
 const limbs=[];
 for(let i=0;i<2;i++){const s=sides[i],tag=i?'R':'L';
  const hip=b('hip'+tag,s*k.hip,-.04*scale,0,root),knee=b('knee'+tag,0,-k.thigh,0,hip),ankle=b('ankle'+tag,0,-k.shin,0,knee);
  const shoulder=b('shoulder'+tag,s*k.shoulder,-.015*scale,0,chest),elbow=b('elbow'+tag,s*.035*scale,-k.upper,0,shoulder),wrist=b('wrist'+tag,0,-k.lower,0,elbow);
  limbs.push({s,hip,knee,ankle,shoulder,elbow,wrist,tag});
 }
 root.updateMatrixWorld(true);const pos={};for(const bone of bones){pos[bone.name]=bone.getWorldPosition(new T.Vector3());}
 return{k,bones,names,pos,root,spine,chest,neck,head,limbs};
}
function buildGeometry(athlete,team,gear,rig){
 const {look}=athlete,{k,names,pos}=rig,{scale:s,body:B}=k,P=palette(athlete,team,gear),skin=look.skin,parts=[];
 const add=(sculpt,weight,ao=false)=>addSkin(parts,sculpt.geo(ao),weight);
 const torso=new Sculpt(),pel=k.pelvis,should=pos.chest.y,neck=pos.neck.y,waist=.205*B.hip*s;
 // Tapered neck and fitted shirt from pelvis through anatomically curved shoulders.
 const throat=new Sculpt();
 throat.loft(skin,[row(neck-.148*s,.106*B.neck*s,.078*s,0),
  row(neck-.076*s,.102*B.neck*s,.086*s,0),
  row(neck+.012*s,.099*B.neck*s,.101*s,-.008*s),
  row(neck+.092*s,.108*B.neck*s,.112*s,-.005*s),
  row(neck+.148*s,.115*B.neck*s,.118*s)],{...SKIN,n:28,steps:15});
 const throatWeights=y=>y<=neck?weightSpec(names.chest,names.neck,(y-neck+.098*s)/(.098*s)):weightSpec(names.neck,names.head,(y-neck)/(.114*s));
 add(throat,(x,y)=>throatWeights(y));
 const clothPoint=(x,y,side=1)=>[x*s,pel+y*s,s*shirtDepth(B,x,y,side)];
 const shirt=garment(B,'shirt',s,pel,P.shirt,P.trim,gear._lod);
 addSkin(parts,shirt,(x,y,z)=>{const a=Math.abs(x),tag=x<0?'L':'R';if(y>pel+.30*s&&a>.22*B.w*s){return weightSpec(names.chest,names['shoulder'+tag],(a-.19*B.w*s)/(.13*B.w*s));}return y>pel+.28*s?weightSpec(names.spine,names.chest,(y-pel-.28*s)/(.24*s)):weightSpec(names.pelvis,names.spine,(y-pel)/(.30*s));});

 // Stitched two-digit squad number on the front and back, slightly raised from cloth.
 const digitSegments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
 const segment={a:[[-.030,.045],[.030,.045]],b:[[.034,.041],[.034,.005]],c:[[.034,-.005],[.034,-.041]],d:[[-.030,-.045],[.030,-.045]],e:[[-.034,-.041],[-.034,-.005]],f:[[-.034,.005],[-.034,.041]],g:[[-.030,0],[.030,0]]};
 const number=String(athlete.number);for(let j=0;j<number.length;j++){const x=(j-(number.length-1)/2)*.087*s;for(const seg of digitSegments[Number(number[j])]){const pts=segment[seg];for(const side of [-1,1])torso.line(P.trim,.008*s,pts.map(([dx,dy])=>[...clothPoint(side*(x/s+dx),.32+dy,side)]),{n:7,steps:3,finish:.05});}}
 if(gear.shirtStyle>=3){for(const sign of [-1,1]){torso.line(P.trim,.006*s,[clothPoint(-sign*.16*B.w,.20),clothPoint(sign*.012*B.w,.34),clothPoint(sign*.19*B.w,.48)],{n:7,steps:10,finish:.12});}}
 // Small original team badge, stitched hem, captain armband is separate below.
 torso.patch(P.trim,[clothPoint(-.107,.41),clothPoint(-.047,.41),clothPoint(-.050,.47),clothPoint(-.108,.47)],.004*s);
 
 add(torso,(x,y)=>y>neck-.06*s?weightSpec(names.chest,names.neck,(y-(neck-.06*s))/(.12*s)):y>pel+.28*s?weightSpec(names.spine,names.chest,(y-pel-.28*s)/(.24*s)):weightSpec(names.pelvis,names.spine,(y-pel)/(.30*s)));
 const shorts=garment(B,'shorts',s,pel,P.shorts,P.trim,gear._lod);
 addSkin(parts,shorts,(x,y)=>{const tag=x<0?'L':'R';return weightSpec(names.pelvis,names['hip'+tag],(pel-y)/(.22*s));});
 if(['robot','future'].includes(team.fantasy)){
   const b=new Sculpt(),cy=k.headCenter,col=team.main,trim=team.secondary;
   b.loft(col,[row(cy-.18*s,.112*s,.124*s,.010*s),row(cy-.12*s,.185*s,.158*s,.018*s),row(cy+.04*s,.208*s,.179*s,.005*s),row(cy+.19*s,.219*s,.190*s,0),row(cy+.28*s,.178*s,.151*s),row(cy+.33*s,.095*s,.096*s)],{n:32,steps:15,shape:.69,finish:.62});
   b.patch(0x142b3f,[[-.177*s,cy-.005*s,.18*s],[.177*s,cy-.005*s,.18*s],[.166*s,cy+.115*s,.17*s],[-.166*s,cy+.115*s,.17*s]],.035*s);
   for(const side of sides){b.stud(trim,side*.091*s,cy+.055*s,.224*s,.058*s,.020*s,.010*s,{n:20,m:8,finish:.95});b.stud(0x425369,side*.21*s,cy+.02*s,0,.039*s,.075*s,.065*s,{n:17,m:10,finish:.65});b.stud(trim,side*.236*s,cy+.02*s,0,.018*s,.038*s,.037*s,{n:14,m:8,finish:.85});}
   b.patch(0x40516d,[[-.125*s,cy-.112*s,.153*s],[.125*s,cy-.112*s,.153*s],[.109*s,cy-.048*s,.176*s],[-.109*s,cy-.048*s,.176*s]],.02*s);
   for(let j=0;j<5;j++)b.line(trim,.004*s,[[(-.08+j*.04)*s,cy-.095*s,.179*s],[(-.08+j*.04)*s,cy-.063*s,.187*s]],{n:6,steps:3,finish:.65});add(b,[names.head,names.head,0]);
 }else if(team.fantasy==='animal'){
   const b=new Sculpt(),cy=k.headCenter,species=athlete.number%4,fur=[0xb4814f,0x9d6d33,0xc9aa6f,0x665850][species],cream=0xe9cda3;const w=.221*s;
   b.stud(fur,0,cy+.045*s,0,w,.247*s,.203*s,{n:40,m:26,finish:.12});
   for(const side of sides){
    const ear=species===0||species===1?.12:.085,ey=cy+.245*s;
    b.sweep(fur,[[side*.153*s,ey-.06*s,0,.080*s,.050*s],[side*.19*s,ey+.04*s,.006*s,.072*s,.038*s],[side*(.19+ear*.34)*s,ey+ear*s,.006*s,.004*s,.004*s]],{n:14,steps:10,axis:[0,0,1],finish:.08});
    b.stud(cream,side*.175*s,ey+.015*s,.043*s,.038*s,.054*s,.021*s,{n:14,m:8,finish:.12});
    b.stud(cream,side*.095*s,cy+.070*s,.168*s,.062*s,.051*s,.036*s,{n:20,m:12,finish:.08});b.stud(0xdbcc8e,side*.087*s,cy+.072*s,.195*s,.025*s,.033*s,.014*s,{n:17,m:10,finish:.27});b.stud(0x1a1a1c,side*.087*s,cy+.072*s,.206*s,.012*s,.020*s,.007*s,{n:14,m:8,finish:.6});
    b.stud(cream,side*.065*s,cy-.064*s,.193*s,.10*s,.075*s,.075*s,{n:24,m:14,finish:.1});
    b.line(0x473321,.006*s,[[side*.13*s,cy+.135*s,.166*s],[side*.071*s,cy+.149*s,.187*s],[side*.035*s,cy+.132*s,.174*s]],{n:8,steps:9,finish:.10});
   }
   b.stud(0x2a2727,0,cy-.013*s,.263*s,.057*s,.041*s,.026*s,{n:22,m:12,finish:.35});b.line(0x392c27,.006*s,[[-.085*s,cy-.106*s,.239*s],[0,cy-.127*s,.247*s],[.085*s,cy-.106*s,.239*s]],{n:8,steps:12});
   if(species===2||species===3)for(let j=0;j<5;j++){let a=j*1.21;b.stud(tint(fur,.7),sin(a)*.196*s,cy+.065*s,cos(a)*.173*s,.040*s,.070*s,.035*s,{n:12,m:8,finish:.12});}
   add(b,[names.head,names.head,0]);
 }else for(const geo of anatomicalHead(look,k.headCenter,s))addSkin(parts,geo,(x,y,z)=>y<neck+.114*s&&z<.085*s?throatWeights(y):[names.head,names.head,0]);
 for(const l of rig.limbs){
  const {s:side,tag}=l,hip=pos['hip'+tag],knee=pos['knee'+tag],ankle=pos['ankle'+tag],sh=pos['shoulder'+tag],el=pos['elbow'+tag],wr=pos['wrist'+tag];
  const leg=new Sculpt(),legR=.103*B.muscle*s,calf=.098*B.muscle*s;
  // Exposed leg and sock are one continuous sweep; no missing knee at a bend.
  leg.loft(skin,[row(knee.y-.095*s,legR*.65,.063*s,0,knee.x,.86),row(knee.y-.060*s,legR*.74,.076*s,.008*s,knee.x),row(knee.y-.035*s,legR*.82,.090*s,.012*s,knee.x),row(knee.y+.08*s,legR*.90,.105*s,0,knee.x),row(hip.y-.245*s,legR,.109*B.muscle*s,0,hip.x),row(hip.y-.175*s,legR*.72,.072*B.muscle*s,0,hip.x)],{...SKIN,n:26,steps:16});
  // proper separate shorts legs with cuff and subtle cloth folds

  leg.loft(P.socks,[row(ankle.y-.058*s,.059*s,.064*s,0,ankle.x),row(ankle.y+.08*s,.071*s,.074*s,0,ankle.x),row(ankle.y+.23*s,calf,.096*B.muscle*s,.003*s,ankle.x),row(knee.y-.036*s,legR*.88,.094*s,.010*s,knee.x)],{...CLOTH,n:25,steps:14});
  for(const y of [knee.y-.085*s,knee.y-.118*s])leg.loft(P.trim,[row(y-.012*s,legR*.88,.094*s,.01*s,knee.x),row(y+.008*s,legR*.88,.094*s,.01*s,knee.x)],{...CLOTH,n:22,steps:2});
  add(leg,(x,y)=>y<ankle.y+.08*s?weightSpec(names['ankle'+tag],names['knee'+tag],(y-ankle.y+.04*s)/(.12*s)):y<knee.y+.095*s?weightSpec(names['hip'+tag],names['knee'+tag],(knee.y+.095*s-y)/(.19*s)):[names['hip'+tag],names['hip'+tag],0]);
  const foot=new Sculpt();shoe(foot,ankle.x,ankle.y-.156*s,.020*s,.079*B.muscle*s,.156*s,P.shoe,gear.bootTrim??P.trim,gear.bootsStyle||0);
  add(foot,[names['ankle'+tag],names['ankle'+tag],0]);
  const arm=new Sculpt(),radius=.095*B.muscle*s;
  // Seam at sleeve/cuff only: forearm and upper arm skin are continuously skinned.
  arm.sweep(skin,[[sh.x,sh.y-.045*s,sh.z,radius*.78,radius*.81],[sh.x+side*.018*s,sh.y-.15*s,0,radius*.96,radius*.92],[el.x,el.y,0,radius*.71,radius*.78],[el.x,el.y-.11*s,0,radius*.78,radius*.88],[wr.x,wr.y+.04*s,0,.050*s,.056*s],[wr.x,wr.y-.055*s,0,.044*s,.048*s]],{...SKIN,n:23,steps:20,axis:[1,0,0]});

  add(arm,(x,y)=>y<wr.y+.06*s?weightSpec(names['elbow'+tag],names['wrist'+tag],(wr.y+.06*s-y)/(.08*s)):y<el.y+.09*s?weightSpec(names['shoulder'+tag],names['elbow'+tag],(el.y+.09*s-y)/(.18*s)):[names['shoulder'+tag],names['shoulder'+tag],0]);
  addSkin(parts,anatomicalHand(look,wr,side,s,athlete.role==='KL'||gear.gloves,gear.gloveColor),[names['wrist'+tag],names['wrist'+tag],0]);
  if(athlete.role==='KL'||gear.gloves){const g=new Sculpt(),c=gear.gloveColor||0x23527f;
   g.loft(tint(c,.62),[row(wr.y-.028*s,.057*s,.073*s,wr.z,wr.x),row(wr.y+.055*s,.060*s,.071*s,wr.z,wr.x)],{...LEATHER,n:24,steps:4});
   g.stud(tint(c,1.24),wr.x+side*.041*s,wr.y-.07*s,wr.z,.023*s,.057*s,.066*s,{n:14,m:10,finish:.52});if(gear.glovesStyle>=3)g.line(0xe4bc66,.007*s,[[wr.x+side*.054*s,wr.y-.03*s,wr.z-.05*s],[wr.x+side*.064*s,wr.y-.08*s,wr.z],[wr.x+side*.052*s,wr.y-.095*s,wr.z+.052*s]],{n:8,steps:8});add(g,[names['wrist'+tag],names['wrist'+tag],0]);}

 }
 // Legendary opponents have physical, theme-specific pieces, not a color swap.
 if(team.fantasy){const f=team.fantasy,cy=k.headCenter,shell=new Sculpt(),trim=team.secondary,color=team.main;
  if(['robot','future'].includes(f)){shell.sweep(trim,[[0,cy+.30*s,-.025*s,.027*s],[0,cy+.43*s,-.025*s,.019*s]],{n:12,steps:6,finish:.65});shell.stud(trim,0,cy+.43*s,-.025*s,.04*s,.04*s,.04*s,{finish:.9});}
  else if(['alien','ice','legend'].includes(f)){
   shell.loft(color,[row(cy+.09*s,.219*s,.192*s,0),row(cy+.22*s,.224*s,.196*s,0),row(cy+.32*s,.17*s,.159*s,0),row(cy+.37*s,.045*s,.052*s,0)],{n:30,steps:11,finish:.50});
   shell.loft(trim,[row(cy+.092*s,.226*s,.196*s),row(cy+.117*s,.226*s,.197*s)],{n:30,steps:4,finish:.66});
   if(f==='robot'||f==='future')shell.patch(0x19334d,[[-.19*s,cy+.08*s,.18*s],[.19*s,cy+.08*s,.18*s],[.18*s,cy+.18*s,.16*s],[-.18*s,cy+.18*s,.16*s]],.028*s);
   if(f==='alien')for(const side of sides){shell.sweep(trim,[[side*.13*s,cy+.29*s,0,.032*s],[side*.20*s,cy+.39*s,0,.02*s],[side*.24*s,cy+.45*s,0,.008*s]],{n:10,steps:8,finish:.55});shell.stud(trim,side*.24*s,cy+.45*s,0,.032*s,.032*s,.032*s,{finish:.70});}
   if(f==='legend')for(let j=0;j<5;j++){const a=j*tau/5;shell.sweep(trim,[[sin(a)*.19*s,cy+.23*s,cos(a)*.19*s,.035*s],[sin(a)*.19*s,cy+.37*s,cos(a)*.19*s,.025*s],[sin(a)*.17*s,cy+.42*s,cos(a)*.17*s,.006*s]],{n:8,steps:6,finish:.85});shell.stud(0xefca61,sin(a)*.17*s,cy+.42*s,cos(a)*.17*s,.021*s,.021*s,.021*s,{finish:.8});}
   if(f==='ice')for(let j=0;j<5;j++){const a=j*tau/5;shell.sweep(j%2?trim:0x4fafe3,[[sin(a)*.16*s,cy+.19*s,cos(a)*.16*s,.055*s],[sin(a)*.22*s,cy+.39*s,cos(a)*.22*s,.040*s],[sin(a)*.25*s,cy+.46*s,cos(a)*.25*s,.001*s]],{n:6,steps:6,finish:.65});}
  }else if(['pirate','ninja','dark','star','hero','fire','ghost'].includes(f)){
   shell.loft(f==='pirate'?0x961d38:color,[row(cy+.13*s,.219*s,.205*s),row(cy+.186*s,.218*s,.201*s)],{n:30,steps:5,finish:.04});
   if(f==='ninja'||f==='ghost')shell.loft(f==='ninja'?0x131d30:0x7ad5da,[row(cy-.09*s,.16*s,.16*s,.026*s),row(cy-.02*s,.18*s,.186*s,.028*s),row(cy+.008*s,.17*s,.185*s,.027*s)],{n:30,steps:8,finish:.06});
   if(f==='pirate'){shell.loft(0x202438,[row(cy+.20*s,.225*s,.197*s),row(cy+.31*s,.244*s,.205*s),row(cy+.34*s,.205*s,.166*s)],{n:32,steps:9,finish:.13});shell.grid(0x202438,36,8,(u,v)=>{const a=u*tau,r=.18+.17*v,y=cy+(.22+.08*v+.048*Math.cos(a*3)*v)*s;return[sin(a)*r*s,y,cos(a)*r*.80*s,.9+.1*v]},true,false,.12,.45);shell.line(trim,.010*s,Array.from({length:37},(_,j)=>{const a=j*tau/36;return[sin(a)*.35*s,cy+(.30+.048*cos(a*3))*s,cos(a)*.28*s]}),{n:8,steps:36,finish:.6});}
   if(f==='pirate')shell.sweep(0x9a2638,[[.20*s,cy+.15*s,-.03*s,.04*s],[.23*s,cy+.06*s,-.09*s,.035*s],[.26*s,cy-.025*s,-.16*s,.002*s]],{n:10,steps:10,finish:.08});
   if(f==='hero'||f==='star'||f==='dark')shell.stud(trim,0,cy+.16*s,.208*s,.047*s,.032*s,.014*s,{finish:.6});
   if(f==='fire')for(let j=0;j<5;j++){const x=(j-2)*.065*s;shell.sweep(j%2?0xf99d34:0xdc492a,[[x,cy+.18*s,.03*s,.045*s],[x+.021*s,cy+.31*s,0,.045*s],[x+.038*s,cy+.40*s,-.03*s,0]],{n:10,steps:10,finish:.45});}
  }else if(['viking','myth'].includes(f)){
   shell.loft(color,[row(cy+.105*s,.221*s,.198*s),row(cy+.23*s,.224*s,.195*s),row(cy+.30*s,.173*s,.152*s),row(cy+.355*s,.052*s,.052*s)],{n:28,steps:12,finish:.46});
   for(const side of sides){const h=f==='animal'?.17:.25;shell.sweep(f==='animal'?trim:0xe6cfaa,[[side*.19*s,cy+.21*s,0,.062*s],[side*.25*s,cy+.26*s,0,.052*s],[side*.28*s,cy+(.26+h)*s,-.01*s,.001*s]],{n:14,steps:12,finish:.56});}
  }
  if(shell.p.length)add(shell,[names.head,names.head,0]);
  if(['robot','ice','fire','myth','legend','viking','future'].includes(f))for(const side of sides){const tag=side<0?'L':'R',sh=pos['shoulder'+tag],b=new Sculpt();b.loft(color,[row(sh.y-.13*s,.108*B.muscle*s,.119*B.muscle*s,0,sh.x),row(sh.y-.045*s,.144*B.muscle*s,.127*B.muscle*s,0,sh.x),row(sh.y+.035*s,.105*B.muscle*s,.085*B.muscle*s,0,sh.x),row(sh.y+.056*s,.025*s,.031*s,0,sh.x)],{n:22,steps:9,finish:.53});b.stud(trim,sh.x,sh.y-.05*s,.116*s,.048*s,.044*s,.015*s,{finish:.6});add(b,[names['shoulder'+tag],names['shoulder'+tag],0]);}
 }
 // Visible optional gear is made as actual solid geometry in rest space.
 const accessory=new Sculpt();
 if(gear.armband||athlete.name==='Alp'){const sh=pos.shoulderL;accessory.sweep(gear.armbandColor??0xffd33f,[[sh.x,sh.y-.12*s,0,.095*B.muscle*s,.096*B.muscle*s],[sh.x,sh.y-.19*s,0,.095*B.muscle*s,.096*B.muscle*s]],{...CLOTH,n:24,steps:5});add(accessory,[names.shoulderL,names.shoulderL,0]);}
 if(gear.wristband){for(const tag of ['L','R']){const q=pos['wrist'+tag],b=new Sculpt();b.loft(gear.wristColor??0xeee9da,[row(q.y+.01*s,.057*s,.061*s,0,q.x),row(q.y+.065*s,.064*s,.067*s,0,q.x)],{...CLOTH,n:22,steps:4});add(b,[names['wrist'+tag],names['wrist'+tag],0]);}}
 if(gear.headband){const b=new Sculpt(),cy=k.headCenter+.184*s;b.loft(gear.headColor??0xeec54a,[row(cy-.027*s,.218*s,.200*s,.006),row(cy+.020*s,.219*s,.202*s,.006)],{...CLOTH,n:36,steps:5});add(b,[names.head,names.head,0]);}
 if(gear.kneepad)for(const tag of ['L','R']){const q=pos['knee'+tag],b=new Sculpt();b.stud(gear.padColor??0x283140,q.x,q.y,.092*s,.083*s,.098*s,.028*s,{n:18,m:10,finish:.48});add(b,[names['knee'+tag],names['knee'+tag],0]);}
 const geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());geometry.computeBoundingBox();geometry.computeBoundingSphere();contact(geometry);if(gear._lod){const compact=compactSkinned(geometry,.028);geometry.dispose();return compact;}return geometry;
}
export function makeFootballer(athlete,team,gear={}){
 const rig=skeleton(athlete.look),key=JSON.stringify([athlete.id,athlete.number,athlete.look,team.id,gear,athlete.role]);
 let entry=PARTS.get(key);if(!entry){entry={g:buildGeometry(athlete,team,gear,rig),refs:0};PARTS.set(key,entry);}else{PARTS.delete(key);PARTS.set(key,entry);}entry.refs++;pruneModels();const g=entry.g;
 const mesh=new T.SkinnedMesh(g,anatomyMaterial);mesh.name=athlete.name+' · skinned athlete';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.add(rig.root);mesh.bind(new T.Skeleton(rig.bones));mesh.position.y=-g.boundingBox.min.y;const root=new T.Group();root.add(mesh);root.userData.rig=rig;root.userData.mesh=mesh;root.userData.athlete=athlete;let released=false;root.userData.dispose=()=>{if(released)return;released=true;entry.refs=Math.max(0,entry.refs-1);mesh.skeleton.dispose();pruneModels();};
 // Blend only action transitions. Continuous strides keep exact foot timing.
 const previous=rig.bones.map(b=>b.quaternion.clone());
 let priorAction=null,blendLeft=0,previousY=rig.root.position.y;
 root.userData.pose=(time,state={},dt=1/60)=>{
  const action=state.action||'idle',smooth=state.live&&priorAction;
  if(smooth&&action!==priorAction){
   const locomotion=a=>['idle','walk','run','sprint'].includes(a);
   const immediate=['shoot','pass','lift','volley','heading','bicycle','land'].includes(action);
   blendLeft=immediate?0:locomotion(action)&&locomotion(priorAction)?0:.09;
  }
  if(smooth&&dt===0)return;
  pose(rig,mesh,time,state,dt);
  const weight=smooth&&blendLeft>0?Math.min(1,dt/blendLeft):1;
  for(let i=0;i<rig.bones.length;i++){
   const q=rig.bones[i].quaternion;
   if(weight<1)q.slerp(previous[i],1-weight);
   previous[i].copy(q);
  }
  rig.root.position.y=previousY+(rig.root.position.y-previousY)*weight;
  previousY=rig.root.position.y;blendLeft=Math.max(0,blendLeft-dt);priorAction=action;
 };
 root.userData.pose(0,{action:'idle',speed:0});
 return root;
}
function pose(rig,mesh,time,state,dt){
 const {root,spine,chest,neck,head,limbs,k}=rig,action=state.action||'idle',speed=state.speed??Math.hypot(state.vx||0,state.vz||0),move=speed>.12,run=clamp(speed/8),phase=state.stride??(time*11+(state.seed||0)*.21),d=Math.atan2(state.vx||0,state.vz||0)-(state.yaw||0),forward=cos(d),lateral=sin(d);
 const t=state.actionTotal?clamp(1-(state.actionTime||0)/state.actionTotal):.5;
 // Step phase travels with the athlete. Solve both legs against the pitch.
 const bob=move?run*(-.034-.039*sin(phase)**2):.003*sin(time*2.3);
 root.position.y=k.pelvis+k.scale*bob;root.rotation.set(0,0,0);
 spine.rotation.set(move?.12*forward*run:0,move?sin(phase)*.045:0,move?-.045*lateral:0);chest.rotation.set(.02,move?sin(phase)*-.07:0,.023*sin(time*2.7));neck.rotation.set(0,.035*sin(time*1.5),0);head.rotation.set(0,.025*sin(time*1.7),0);
 for(const l of limbs){
  const s=l.s,stride=-sin(phase)*s*run,swing=Math.max(0,-cos(phase)*s);
  const lift=run*(.30*swing*swing+.045*swing);
  const reach=stride*.324,down=.832+bob-lift;
  const span=Math.min(.83199,Math.hypot(reach,down));
  const bend=Math.acos(Math.max(-1,Math.min(1,(span*span-.43**2-.402**2)/(2*.43*.402))));
  const hip=-Math.atan2(reach*forward,down)-Math.atan2(.402*sin(bend),.43+.402*cos(bend));
  const roll=Math.atan2(reach*lateral,down)+s*.033;
  l.hip.rotation.set(hip,lateral*.14*run,roll);
  l.knee.rotation.set(bend,0,0);
  l.ankle.rotation.set(-hip-bend+.52*swing*run,0,-roll);
  l.shoulder.rotation.set(stride*.72*forward,0,s*(.17+run*.065)+stride*.15*lateral);
  l.elbow.rotation.set(-.27-run*.67+stride*.14,0,s*-.04);l.wrist.rotation.set(.08,0,s*.03);
 }
 if(action==='heading'){
  const drive=sin(pi*t);
  spine.rotation.x=.46*drive;neck.rotation.x=.29*drive;head.rotation.x=.16*drive;
  for(const l of limbs){l.shoulder.rotation.set(.58*drive,0,l.s*(.22+.63*drive));l.hip.rotation.x=.27*drive;l.knee.rotation.x=.65*drive;l.ankle.rotation.x=-.30*drive;}
 }else if(action==='lift'||action==='volley'){
  const kick=limbs[1],support=limbs[0],swing=sin(pi*(.33+.67*t)),air=action==='volley';
  kick.hip.rotation.x=-(air?1.52:.91)*swing;kick.knee.rotation.x=.24*swing;kick.ankle.rotation.x=air?.2:-.5*swing;
  support.hip.rotation.x=air?.18*swing:-.13;support.knee.rotation.x=air?.86*swing:.24;support.ankle.rotation.x=-.1;
  spine.rotation.x=-(air?.29:.12)*swing;chest.rotation.y=.31*swing;
  for(const l of limbs)l.shoulder.rotation.z=l.s*(.22+.75*swing);
 }else if(['pass','shoot','special','bicycle'].includes(action)){
  const special=state.skill||'',style=[...special].reduce((n,c)=>n+c.charCodeAt(0),0)%7,leg=limbs[style%2],other=limbs[1-style%2],kicking=Math.sin(pi*clamp(.25+t*.75)),follow=Math.sin(pi*clamp((t-.10)/.90));
  // The simulation releases the ball at contact. The rendered foot is already
  // extended on that frame, and follows through before planting again.
  leg.hip.rotation.x=-1.12*(1-t)**1.45-.25*kicking;
  leg.knee.rotation.x=.22*kicking;leg.ankle.rotation.x=-.20*kicking;
  other.hip.rotation.x=-.16*kicking;other.knee.rotation.x=.18*kicking;
  spine.rotation.x=-.12*kicking;chest.rotation.y=.28*kicking;limbs[0].shoulder.rotation.z=-.65*kicking-.18;limbs[1].shoulder.rotation.z=.50*kicking+.18;
  if(action==='bicycle'){const arc=sin(pi*t);root.rotation.x=-1.56*arc;root.position.y+=.18*arc;other.hip.rotation.x=-1.27*follow;leg.hip.rotation.x=-1.29*cos(t*pi);leg.knee.rotation.x=.36*arc;for(const l of limbs)l.ankle.rotation.x=-.18*arc;}
  if(action==='special'){
   if(style===0){root.position.y+=.40*kicking;root.rotation.z=.30*follow;leg.hip.rotation.x-=.30*kicking;}
   if(style===1){root.rotation.y=.65*follow;spine.rotation.z=.36*kicking;leg.hip.rotation.z=.42*kicking;}
   if(style===2){root.position.y+=.22*kicking;other.hip.rotation.x=.44*follow;limbs[0].shoulder.rotation.x=-.9*kicking;}
   if(style===3){root.rotation.x=-.62*kicking;root.position.y+=.50*kicking;leg.knee.rotation.x=.38*follow;}
   if(style===4){root.rotation.z=-.56*kicking;spine.rotation.y=-.6*follow;leg.hip.rotation.z=-.45*kicking;}
   if(style===5){limbs[0].shoulder.rotation.z=-1*kicking;limbs[1].shoulder.rotation.z=.8*kicking;root.position.y+=.25*kicking;}
   if(style===6){root.rotation.y=-.85*follow;leg.hip.rotation.x-=.25*kicking;other.knee.rotation.x=.36*follow;}
  }
 }else if(['tackle','roll','dash','feint','dodge'].includes(action)){
  const a=sin(pi*t);if(action==='roll'){root.rotation.x=tau*t;root.position.y+=.25*a;}else if(action==='tackle'){root.rotation.x=-.66*a;root.position.y-=.30*a;limbs[0].hip.rotation.x=-.87*a;limbs[1].hip.rotation.x=-.38*a;}else {spine.rotation.x=.24*a;root.rotation.z=.26*a;limbs[0].hip.rotation.x=-.65*a;limbs[1].hip.rotation.x=.42*a;}
 }else if(action==='jump'){
  const arc=sin(pi*t);
  for(const l of limbs){
   l.hip.rotation.x=-(l.s>0?.92:.26)*arc;l.knee.rotation.x=(l.s>0?.74:1.16)*arc;
   l.ankle.rotation.x=-.18*arc;l.shoulder.rotation.set(l.s*.56*arc,0,l.s*(.18+.71*arc));
  }
  spine.rotation.x=.13*arc;
 }else if(action==='land'){
  const sink=.39*sin(pi*t);root.position.y-=.832*k.scale*(1-cos(sink));
  for(const l of limbs){l.hip.rotation.x=-sink;l.knee.rotation.x=2*sink;l.ankle.rotation.x=-sink;l.shoulder.rotation.z=l.s*(.22+sink);}
  spine.rotation.x=.56*sink;
 }else if(['save','dive'].includes(action)){
  const a=sin(pi*t),side=state.side||1;root.rotation.z=side*.85*a;root.position.y+=.12*a;for(const l of limbs){l.shoulder.rotation.set(-.90*a,0,l.s*(.24+1.05*a));l.elbow.rotation.x=-.38*a;l.hip.rotation.z=l.s*.20*a;}
 }else if(action==='celebrate'){
  const v=sin(pi*t),celebration=(state.seed||0)%3;for(const l of limbs){l.shoulder.rotation.z=l.s*(.24+1.45*v);l.elbow.rotation.x=-.65*v;if(celebration===1)l.shoulder.rotation.x=-.8*v;}
  root.position.y+=Math.abs(sin(t*pi*3))*.17;spine.rotation.y=.28*sin(t*tau);
 }else if(action==='portrait'){const variant=(state.seed||0)%5;root.position.y-=.035;spine.rotation.set(.01,.07*(variant-2),.025*(variant-2));head.rotation.set(-.025,.09*Math.sin(time*.75),.03*(variant-2));for(const l of limbs){l.hip.rotation.x=l.s*.09*(variant===2?1:-1);l.knee.rotation.x=.11;l.ankle.rotation.x=-.07;l.shoulder.rotation.z=l.s*(.12+variant*.035);l.shoulder.rotation.x=variant===0?-.27:variant===3?-.15:l.s*.08;l.elbow.rotation.x=variant===1?-.78:variant===2?-.46:-.30;}if(variant===1){limbs[0].shoulder.rotation.z=-.52;limbs[0].elbow.rotation.x=-.82;}
 }else if(action==='stun'){
  const a=sin(pi*t);root.rotation.z=.25*a;root.position.y-=.06*a;for(const l of limbs){l.shoulder.rotation.z=l.s*(.3+.35*a);}
 }
}
function lerpAngle(a,b,t){return a+(b-a)*t;}
export function clearModelCache(){for(const [key,e] of PARTS){if(e.refs===0){e.g.dispose();PARTS.delete(key);}}}
