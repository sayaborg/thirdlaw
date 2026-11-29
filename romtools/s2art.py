from inject import *
import numpy as np, json, io, base64
def s16(v): return v-65536 if v>=32768 else v
def crop_at(x,y,R=40,Rx=None):
    Rx=Rx or R
    P=parse2(e.save())
    def sel(ob):
        cx=ob['x']+ob['size']/2; cy=((ob['y']+1)&0xff)+ob['size']/2
        return abs(cx-x)<Rx and abs(cy-y)<R
    im=render2(P,3,0x4000,sel=sel); a=im[...,3]>0
    if not a.any(): return None
    ys,xs=np.nonzero(a); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    return Image.fromarray(im[y0:y1,x0:x1]), (int(x-x0),int(y-y0))
out={}; meta={}
def put(name,res):
    if res is None: print(name,'なし'); return
    im,anc=res; b=io.BytesIO(); im.save(b,'PNG'); out[name]='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(); meta[name]=[int(im.size[0]),int(im.size[1]),int(anc[0]),int(anc[1])]; im.save('/tmp/art_%s.png'%name); print(name,im.size,anc)
base=open('st_stage2_fly.bin','rb').read()
def inj(tpl,frames,pos=(120,70),extra={}):
    e.load(base); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    inject(slot,tpl,pos[0],pos[1],extra)
    for f in range(frames):
        w16(0x14ec,30); w16(0x14f0,200); w16(0x14d4,256); e.step([])
    r=R(); return s16(rd16(r,slot+0x22)),s16(rd16(r,slot+0x26)),slot
x,y,_=inj(0x9a6b,6); put('s2rock',crop_at(x,y,24))
x,y,_=inj(0x9a85,20,(200,90)); put('s2e1e',crop_at(x,y,34))
x,y,_=inj(0x9adf,12,(200,90)); put('s2e22',crop_at(x,y,34))
# ミサイル：1E が撃った直後の B026 を探す
e.load(base); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]; inject(slot,0x9a85,200,120,{})
for f in range(30): w16(0x14ec,30); w16(0x14f0,200); w16(0x14d4,256); e.step([])
r=R()
for s in range(0x1286,0x14ca,0x3a):
    if rd16(r,s)==0xb026: put('s2missile',crop_at(s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),9)); print('missile angle',hex(rd16(r,s+0x2a))); break
# 後半の物体：設備の入口の状態で、機雷 2A・砲台 26 を置く
base=open('st_s2_inside.bin','rb').read()
import json as J
k=J.load(open('scenes/kinds.json'))
for name,kind,fr,R_ in (('s2mine',0x2a,6,14),('s2turret',0x26,6,14),('s2e28',0x28,10,30)):
    x,y,_=inj(k[str(kind)]['templates'][0]['tpl'],fr,(180,60)); put(name,crop_at(x,y,R_))
# ボス：本体と岩
e.load(open('st_s2_bossarea.bin','rb').read())
for f in range(336): w16(0x14d4,256); r=R(); e.step(['B'] if (r[0x3ce]==1 and f%8<4) else [])
r=R(); bx,by=s16(rd16(r,0x1748+0x22)),s16(rd16(r,0x1748+0x26)); print('boss',bx,by)
P=parse2(e.save())
def selb(ob): return ob['x']+ob['size']/2>bx-44 and ob['x']<300
im=render2(P,3,0x4000,W=400,sel=selb); a=im[...,3]>0; ys,xs=np.nonzero(a); print('boss bbox',xs.min(),xs.max(),ys.min(),ys.max())
put('s2boss',(Image.fromarray(im[ys.min():ys.max()+1,xs.min():xs.max()+1]),(bx-xs.min(),by-ys.min())))
segs=[(s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26))) for s in range(0x1578,0x1748,0x3a) if rd16(r,s)]
print(segs)
for (sx,sy) in segs:
    if 40<sy<200: put('s2bossrock',crop_at(sx,sy,20)); break
e.shot('/tmp/bossshot.png')
json.dump(out,open('/tmp/art_s2.json','w')); json.dump(meta,open('/tmp/art_s2_meta.json','w')); print(meta)
