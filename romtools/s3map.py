import sys, json, numpy as np
from extract_all import *
from PIL import ImageDraw
sc=sys.argv[1]; st=sys.argv[2]
x=extract(open(st,'rb').read()); im=Image.fromarray(x['img']).convert('RGBA'); bg=Image.new('RGB',im.size,(0,0,30)); bg.paste(im,(0,0),im)
bg.save('/tmp/sc%s_plain.png'%sc)
A=x['attr']; a=np.array(bg).astype(float); M=np.kron(A,np.ones((16,16),int))!=0
a[M]=a[M]*0.6+np.array([0,110,40])*0.4; im2=Image.fromarray(a.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(im2)
for kd,ox,oy,sub in json.load(open('scenes/objects.json'))[str(int(sc))]:
    d.rectangle((ox-4,oy-4,ox+4,oy+4),outline=(255,255,0)); d.text((ox+6,oy-6),'%02X'%kd,fill=(255,255,0))
im2.save('/tmp/sc%smap.png'%sc); print(im2.size, x['W'],x['H'],x['cam'])
