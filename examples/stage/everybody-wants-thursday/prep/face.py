"""Finds mouth, eyes, chin of the faces in full/NUMBER.jpg: python3 face.py NUMBER...  Needs mediapipe 0.10, pillow. Writes mesh.json for prep.py"""
import mediapipe as mp,sys,json,os
from PIL import Image,ImageDraw
import numpy as np
fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True,max_num_faces=1,min_detection_confidence=.2)
fd=mp.solutions.face_detection.FaceDetection(model_selection=1,min_detection_confidence=.2)
out={}
for i in sys.argv[1:]:
  im=Image.open(f'full/{i}.jpg').convert('RGB');W,H=im.size
  s=im.copy();s.thumbnail((1200,1200));r=fd.process(np.array(s))
  if not r.detections: print(i,'no face');continue
  b=r.detections[0].location_data.relative_bounding_box
  cx,cy,sz=(b.xmin+b.width/2)*W,(b.ymin+b.height/2)*H,max(b.width*W,b.height*H)*1.9
  x0,y0=int(cx-sz/2),int(cy-sz/2);c=im.crop((x0,y0,x0+int(sz),y0+int(sz)))
  r=fm.process(np.array(c.resize((1000,1000))))
  if not r.multi_face_landmarks: print(i,'no mesh',int(cx),int(cy),int(sz));continue
  P=[(x0+p.x*sz,y0+p.y*sz) for p in r.multi_face_landmarks[0].landmark];out[i]=P
  d=ImageDraw.Draw(c);k=sz/500
  for q in P: d.ellipse([q[0]-x0-k,q[1]-y0-k,q[0]-x0+k,q[1]-y0+k],fill=(0,255,0))
  c.resize((330,330)).save(f'f-{i}.png');print(i,W,H,'face',int(sz/1.9))
json.dump(out,open('mesh.json','w'))
fs=[Image.open(f'f-{i}.png') for i in out];n=6
m=Image.new('RGB',(n*330,(len(fs)+n-1)//n*330))
for j,f in enumerate(fs): m.paste(f,(j%n*330,j//n*330))
m.save('faces.png')
