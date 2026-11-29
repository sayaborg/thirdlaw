# 画面のスプライトを、物体ごとのかたまりに分けて集める。使い方: python3 capture.py 名前 台本.py [引数…]
import sys, runpy, pickle, hashlib, json, numpy as np
import inject
from inject import e, R, rd16
from snesgfx import blocks, tile4, rgb555, SIZES, CG_OFF, OAM_OFF
import struct
KN={}
for kk,v in json.load(open('scenes/kinds.json')).items():
    for t in v['templates']: KN.setdefault(t['handler'],int(kk))
def s16(v): return v-65536 if v>=32768 else v
STORE={}; SLOTLAB={}; NF=[0]; EVERY=2; CAPN=400
def klass(a):
    if a==0x14ca: return 'player'
    if 0x1578<=a<0x1800: return 'enemy'
    if 0x1286<=a<0x14ca: return 'shot'
    return 'fx'
def book(r):
    objs=[]
    for a in range(0x0854,0x1bc0,0x3a):
        h=rd16(r,a)
        if not h or (rd16(r,a+2)>>8) not in (0x82,0x84): SLOTLAB.pop(a,None); continue
        if a==0x14ca: SLOTLAB[a]='player'
        elif h in KN and klass(a)=='enemy': SLOTLAB[a]='k%02X'%KN[h]
        elif a not in SLOTLAB: SLOTLAB[a]='%s_%04X'%(klass(a),h)
        objs.append((a,s16(rd16(r,a+0x22)),s16(rd16(r,a+0x26))))
    return objs
def tick():
    NF[0]+=1; r=R(); objs=book(r)
    if NF[0]%EVERY: return
    st=e.em.get_state(); b=blocks(st); ppu=b['PPU']; vram=b['VRA']
    cg=struct.unpack('>256H',ppu[CG_OFF:CG_OFF+512]); oam=ppu[OAM_OFF:OAM_OFF+544]
    scene=r[0x19d0]
    # スプライト
    sp=[]
    for i in range(128):
        x,y,t,at=oam[i*4:i*4+4]; hb=(oam[512+i//4]>>((i%4)*2))&3
        x|=(hb&1)<<8
        if x>=256: x-=512
        sz=SIZES[3][hb>>1]; y0=(y+1)&0xff
        if y0>=224: continue
        if x<=-sz: continue
        sp.append((x,y0,sz,t|((at&1)<<8),(at>>1)&7,(at>>6)&1,(at>>7)&1,i))
    n=len(sp)
    if not n: return
    par=list(range(n))
    def fd(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for i in range(n):
        xi,yi,si=sp[i][:3]
        for j in range(i+1,n):
            xj,yj,sj=sp[j][:3]
            if xi<=xj+sj and xj<=xi+si and yi<=yj+sj and yj<=yi+si: par[fd(i)]=fd(j)
    comps={}
    for i in range(n): comps.setdefault(fd(i),[]).append(sp[i])
    for c in comps.values():
        x0=min(s[0] for s in c); y0=min(s[1] for s in c); x1=max(s[0]+s[2] for s in c); y1=max(s[1]+s[2] for s in c)
        clip=(x0<0 or y0<0 or x1>256 or y1>224)
        if clip and (x1-x0)*(y1-y0)<64*64: continue
        cx0,cy0=x0,y0; x0=max(x0,0); y0=max(y0,0); x1=min(x1,256); y1=min(y1,224)
        cand=[o for o in objs if x0-8<=o[1]<=x1+8 and y0-8<=o[2]<=y1+8]
        main=[o for o in cand if klass(o[0]) in ('enemy','player')]
        other=[o for o in cand if klass(o[0]) not in ('enemy','player')]
        dialog=(r[0x3ce]!=64)
        mixed=False
        if dialog and x0<56 and y0>=150: o=None; lab='portrait'
        elif dialog and not cand: continue
        else:
            if len(main)>=1 and any(o[0]==0x14ca for o in main) and len(main)>1: continue
            if len(main)>=1:
                cxm=(x0+x1)/2; cym=(y0+y1)/2; o=min(main,key=lambda q:(q[1]-cxm)**2+(q[2]-cym)**2); mixed=bool(other) or len(main)>1
            elif len(cand)==1: o=cand[0]
            elif len(cand)==0: o=None
            else: continue
            lab=(SLOTLAB[o[0]] if o else 'none')
        lab=lab+('_mix' if mixed else '')+('_clip' if clip else '')
        key=(scene,lab); d=STORE.setdefault(key,{})
        img=np.zeros((y1-y0,x1-x0,4),np.uint8)
        for (x,y,sz,nm,pal,hf,vf,idx) in sorted(c,key=lambda s:-s[7]):
            m=sz//8
            for ty in range(m):
                for tx in range(m):
                    sx=m-1-tx if hf else tx; sy=m-1-ty if vf else ty
                    tn=(nm&0x100)|((nm+(sy<<4))&0xf0)|((nm+sx)&0x0f)
                    wa=0x4000+((tn&0xff)<<4)+(0x1000 if tn&0x100 else 0); addr=(wa&0x7fff)*2
                    t=tile4(vram,addr)
                    if hf: t=t[:,::-1]
                    if vf: t=t[::-1]
                    msk=t>0
                    if not msk.any(): continue
                    pal4=np.array([(*rgb555(cg[128+pal*16+k]),255) for k in range(16)],np.uint8)
                    bx,by=x-x0+tx*8,y-y0+ty*8
                    if bx<0 or by<0 or bx+8>img.shape[1] or by+8>img.shape[0]: continue
                    blk=img[by:by+8,bx:bx+8]
                    blk[msk]=pal4[t][msk]
        a=img[...,3]>0
        if not a.any(): continue
        ys,xs=np.nonzero(a); img=img[ys.min():ys.max()+1,xs.min():xs.max()+1]
        ax=(o[1]-(x0+xs.min())) if o else 0; ay=(o[2]-(y0+ys.min())) if o else 0
        hsh=hashlib.md5(img.tobytes()+str(img.shape).encode()).hexdigest()
        if hsh in d: d[hsh][2]+=1
        elif len(d)<(60 if (clip or mixed) else (150 if lab=='player' else CAPN)): d[hsh]=[img,(int(ax),int(ay)),1]
_step=e.step
def step(keys=()):
    _step(keys); tick()
e.step=step
def run(n,keys=()):
    for _ in range(n): step(keys)
e.run=run
if __name__=='__main__':
    name=sys.argv[1]; script=sys.argv[2]; sys.argv=sys.argv[2:]
    try: runpy.run_path(script,run_name='__main__')
    except SystemExit: pass
    except Exception as ex: print('台本が止まった:',repr(ex)[:200])
    pickle.dump(STORE,open('cap/%s.pkl'%name,'wb'))
    print('保存',name,{('%d/%s'%k):len(v) for k,v in STORE.items()})
