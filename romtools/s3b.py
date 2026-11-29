from inject import *
import json, numpy as np
from PIL import ImageDraw
def s16(v): return v-65536 if v>=32768 else v
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
k=json.load(open('scenes/kinds.json'))
for kk in (0,10,58,60,62):
    if str(kk) in k: print('%02X'%kk, json.dumps(k[str(kk)],ensure_ascii=False)[:330])
e.load(open('st_sc02_15.bin','rb').read())
for f in range(200):
    w16(0x14d4,256); e.step([]); r=R()
    if f%40==0: print(f,'cam',rd16(r,0x1bc),rd16(r,0x1be),'scr',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'v %.3f %.3f'%(s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e)),'$1998',s16(rd16(r,0x1998)),s16(rd16(r,0x199a)))
# 地図：その場の状態から描き直し、当たりと配置を重ねる
from extract_all import extract, render
x=extract(open('st_sc02_15.bin','rb').read()); im=Image.fromarray(x['img']).convert('RGBA'); bg=Image.new('RGB',im.size,(0,0,30)); bg.paste(im,(0,0),im)
A=np.load('scenes/scene_02_attr.npy'); a=np.array(bg).astype(float); M=np.kron(A,np.ones((16,16),int))!=0
a[M]=a[M]*0.6+np.array([0,110,40])*0.4; im2=Image.fromarray(a.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(im2)
for kd,ox,oy,sub in json.load(open('scenes/objects.json'))['2']:
    d.rectangle((ox-4,oy-4,ox+4,oy+4),outline=(255,255,0)); d.text((ox+6,oy-6),'%02X'%kd,fill=(255,255,0))
im2.save('/tmp/sc2map.png'); print(im2.size)
print(sorted(json.load(open('scenes/objects.json'))['2'],key=lambda t:t[1]))
