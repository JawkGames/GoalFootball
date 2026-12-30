"""Derive original game head and hand anatomy from CC0 MakeHuman hm08.
Source: makehumancommunity/makehuman a8bc2d54ff0ac92e78ff71431b1023eda42bf482.
Only head and fully generic hands are extracted; the full body is not shipped.
The folder argument contains pinned base.obj and referenced CC0 target files.
"""
from pathlib import Path
from collections import defaultdict
import json,sys,base64,numpy as np
src=Path(sys.argv[1]);out=Path(sys.argv[2])
v=[];groups=defaultdict(list);g=''
for l in (src/'base.obj').read_text().splitlines():
 if l.startswith('v '):v.append(list(map(float,l.split()[1:])))
 elif l.startswith('g '):g=l.split()[1]
 elif l.startswith('f '):groups[g].append([int(x.split('/')[0])-1 for x in l.split()[1:]])
v=np.array(v);base=v.copy()
def target(name):
 a=np.zeros_like(v)
 for l in (src/(name+'.target')).read_text().splitlines():
  if not l or l.startswith('#'):continue
  p=l.split()
  if len(p)>=4:a[int(p[0])]=list(map(float,p[1:4]))
 return a
base+=sum(target('macrodetails_'+x+'-male-young')/3 for x in ('african','asian','caucasian'))
def select(faces):
 idx=np.unique(np.concatenate(faces));remap={i:j for j,i in enumerate(idx)}
 tri=[]
 for f in faces:
  for j in range(1,len(f)-1):tri.extend([remap[f[0]],remap[f[j]],remap[f[j+1]]])
 return idx,np.array(tri,'<u2')
headfaces=[f for f in groups['body'] if np.all(v[f,1]>5.92) and np.all(np.abs(v[f,0])<1.15)]
hi,ht=select(headfaces)
def enc(a,fmt,scale=1):
 return base64.b64encode(np.round(a*scale).astype(fmt).tobytes()).decode()
def affine(x):
 return (x-np.array([0,7.26,.62]))*np.array([.229,.214,.224])
profiles=[
 [('head_head-oval',.8),('chin_chin-prominent-incr',.4),('nose_nose-scale-depth-incr',.22),('mouth_mouth-angles-up',.28)],
 [('head_head-rectangular',.85),('head_head-fat-decr',.31),('nose_nose-scale-horiz-decr',.44),('mouth_mouth-scale-horiz-decr',.16)],
 [('head_head-diamond',.75),('chin_chin-width-decr',.25),('nose_nose-hump-incr',.33),('mouth_mouth-angles-up',.18)],
 [('head_head-square',.82),('chin_chin-width-incr',.40),('nose_nose-scale-horiz-incr',.34),('chin_chin-prominent-incr',.25)],
 [('head_head-square',.94),('chin_chin-width-incr',.68),('head_head-fat-incr',.14),('nose_nose-hump-incr',.52),('mouth_mouth-upperlip-volume-decr',.32)],
 [('head_head-round',.72),('head_head-fat-incr',.29),('mouth_mouth-angles-up',.64),('mouth_mouth-scale-horiz-incr',.35)]
]
derived=[]
for i,weights in enumerate(profiles):
 a=base.copy()
 for name,f in weights:a+=target(name)*f
 # Facial expression and eyelid shape are fitted on the anatomical mesh,
 # not attached as stickers. Distinct personality profiles.
 for side in ['l','r']:
  a+=target('eyes_'+side+'-eye-height2-decr')*[.18,.24,.08,.27,.48,.10][i]
  a+=target('eyes_'+side+'-eye-bag-decr')*.23
  a+=target('eyes_'+side+'-eye-corner2-up')*[.2,.07,.32,.15,.10,.38][i]
  a+=target('eyes_'+side+'-eye-eyefold-down')*[.14,.10,.06,.22,.25,.05][i]
 if i in (0,3,5):
  a+=target('mouth_mouth-angles-up')*[.38,0,0,.48,0,.56][i]
  a+=target('mouth_mouth-dimples-in')*.21
  a+=target('mouth_mouth-laugh-lines-in')*.16
 if i==4:a+=target('mouth_mouth-angles-down')*.32
 if i==2:a+=target('mouth_mouth-lowerlip-volume-incr')*.25
 if i==5:a+=target('mouth_mouth-upperlip-volume-incr')*.20
 p=affine(a[hi]);eyes=[]
 for side in ['l','r']:
  ix=np.unique(np.concatenate(groups[f'helper-{side}-eye']));q=affine(a[ix]);lo=q.min(0);high=q.max(0);eyes.append([*((lo+high)/2),*((high-lo)/2)])
 derived.append({'p':enc(p,'<i2',30000),'eyes':[[round(float(x),5) for x in e] for e in eyes]})
# Hand basis: wrist-to-middle finger, index-to-pinky, perpendicular palm.
hf=[f for f in groups['body'] if np.all(v[f,0]>=4.02) and np.all(v[f,1]<3.2)];hix,hit=select(hf)
def center(g):return v[np.unique(np.concatenate(groups[g]))].mean(0)
wr=center('joint-l-hand');finger=center('joint-l-finger-3-4');direction=finger-wr;direction/=np.linalg.norm(direction)
lateral=center('joint-l-finger-5-2')-center('joint-l-finger-2-2');lateral-=direction*direction.dot(lateral);lateral/=np.linalg.norm(lateral)
normal=np.cross(direction,lateral);normal/=np.linalg.norm(normal)
h=base[hix]-wr
q=np.stack([h@normal,-h@direction,h@lateral],axis=1)*.106
# Anatomical topology is continuous at each finger root, with gently flexed
# original finger vertices; the neutral base is transformed rather than cut up.
q[:,0]-=.026*np.clip((-q[:,1]-.097)/.09,0,1)**2
q[:,1]=np.maximum(q[:,1],-.23)
data={'heads':derived,'headIndices':enc(ht,'<u2'),'hand':enc(q,'<i2',30000),'handIndices':enc(hit,'<u2'),'counts':[len(hi),len(hix)]}
out.write_text('// Derived CC0 anatomical head and hand surface; no complete base body included. See docs/ASSETS.md.\nexport const ANATOMY='+json.dumps(data,separators=(',',':'))+';\n')
print('head vertices/triangles',len(hi),len(ht)//3,'hand vertices/triangles',len(hix),len(hit)//3,'bytes',out.stat().st_size)
