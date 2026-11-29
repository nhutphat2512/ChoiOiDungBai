"""Render the generated mesh JSON for offline geometry review; originals untouched."""
import json
import sys
import numpy as np
from PIL import Image, ImageDraw
views=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'data/concept-player-preview.json'))
result=Image.new('RGB',(1200,880),'#f8f0df')
light=np.array([-.35,.65,1.]);light/=np.linalg.norm(light)
for n,view in enumerate(views):
 w,h=300,420
 pixels=np.full((h,w,3),[248,240,223],dtype=np.uint8)
 zbuffer=np.full((h,w),-1e9)
 c,s=np.cos(view['yaw']),np.sin(view['yaw'])
 rotation=np.array([[c,0,-s],[0,1,0],[s,0,c]])
 for triangle in view['triangles']:
  v=np.array(triangle['v'])@rotation.T
  normal=np.cross(v[1]-v[0],v[2]-v[0]);length=np.linalg.norm(normal)
  if length<1e-9:continue
  normal/=length
  if normal[2]<0:continue
  uv=np.column_stack((v[:,0]*208+w/2,h-35-v[:,1]*208))
  lo=np.maximum(np.floor(uv.min(axis=0)).astype(int),[0,0]);hi=np.minimum(np.ceil(uv.max(axis=0)).astype(int),[w-1,h-1])
  if (hi<lo).any():continue
  x,y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
  a,b,d=uv;den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1])
  if abs(den)<1e-8:continue
  u=((b[1]-d[1])*(x-d[0])+(d[0]-b[0])*(y-d[1]))/den
  t=((d[1]-a[1])*(x-d[0])+(a[0]-d[0])*(y-d[1]))/den;k=1-u-t
  depth=u*v[0,2]+t*v[1,2]+k*v[2,2]
  z=zbuffer[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
  mask=(u>=0)&(t>=0)&(k>=0)&(depth>z)
  rgb=np.array([int(triangle['color'][i:i+2],16) for i in (1,3,5)])
  shade=.62+.38*max(0,np.dot(normal,light))
  pixels[lo[1]:hi[1]+1,lo[0]:hi[0]+1][mask]=np.clip(rgb*shade,0,255);z[mask]=depth[mask]
 result.paste(Image.fromarray(pixels),(n%4*w,n//4*440))
 ImageDraw.Draw(result).text((n%4*w+15,n//4*440+414),view['gender']+' / '+view['action']+' / '+str(round(view['yaw'],2)),fill='#493528')
result.save(sys.argv[2] if len(sys.argv)>2 else 'data/concept-player-preview.png')
