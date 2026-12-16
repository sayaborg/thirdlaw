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
out=json.load(open('/tmp/art_s2.json')); meta=json.load(open('/tmp/art_s2_meta.json'))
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
x,y,_=inj(0x9a85,50,(200,90)); put('s2e1e',crop_at(x,y,22))
json.dump(out,open('/tmp/art_s2.json','w')); json.dump(meta,open('/tmp/art_s2_meta.json','w')); print(meta)
