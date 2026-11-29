from inject import *
import numpy as np, json, io, base64
def s16(v): return v-65536 if v>=32768 else v
res={}; st={}
for name,btn in (('none',[]),('R',['R'])):
    e.load(open('st_v2.bin','rb').read()); e.run(20)
    for f in range(40): e.step(btn)
    r=R(); px,py=s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)); P=parse2(e.save()); st[name]=(P,px,py)
    L=[(o['x']-px,((o['y']+1)&0xff)-py,o['size'],o['name'],o['pal'],o['hf'],o['i']) for o in obj_list(P,3) if abs(o['x']-px)<60 and abs(((o['y']+1)&0xff)-py)<70 and o['y']<224]
    res[name]=L; print(name,'player',px,py,len(L))
names0=set(t[3] for t in res['none'])
new=[t for t in res['R'] if t[3] not in names0]; print('R で増えた絵:',sorted(new))
P,px,py=st['R']; ids=set(t[6] for t in new)
im=render2(P,3,0x4000,sel=lambda ob: ob['i'] in ids); a=im[...,3]>0; ys,xs=np.nonzero(a)
crop=Image.fromarray(im[ys.min():ys.max()+1,xs.min():xs.max()+1]); print('shield bbox',xs.min()-px,ys.min()-py,crop.size)
crop.save('/tmp/shield.png'); crop.resize((crop.width*6,crop.height*6),Image.NEAREST).save('/tmp/shield6.png')
full=render2(P,3,0x4000,sel=lambda ob: abs(ob['x']-px)<60); Image.fromarray(full).crop((px-40,py-50,px+50,py+40)).resize((540,540),Image.NEAREST).save('/tmp/shield_full.png')
json.dump({'off':[int(xs.min()-px),int(ys.min()-py)],'size':list(crop.size)},open('/tmp/shield_meta.json','w'))
