# 物体が持つ「絵の表」($04=位置の表, $06=タイルの表。$83 にある) を読んで、1 コマずつ正確に組み立てる。
# 使い方: python3 capture2.py 名前 台本.py [引数…]
import os, sys, runpy, pickle, json, struct, numpy as np
import inject
from inject import e, R, rd16
from snesgfx import blocks, tile4, rgb555, CG_OFF, OAM_OFF
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
def W(a): o=(3<<15)|(a&0x7fff); return rom[o]|(rom[o+1]<<8)
def s16(v): return v-65536 if v>=32768 else v
KN={}
for kk,v in json.load(open('scenes/kinds.json')).items():
    for t in v['templates']: KN.setdefault(t['handler'],int(kk))
STORE={}; SEQ={}; LAB={}; LAST={}; NF=[0]
def klass(a):
    if a==0x14ca: return 'player'
    if 0x1504<=a<0x1578: return 'plpart'
    if 0x1578<=a<0x1800: return 'enemy'
    if 0x1286<=a<0x14ca: return 'shot'
    return 'fx'
def plist(p4,p6):
    L=[]
    for i in range(0,4*48,4):
        at=W(p6+i); sz=W(p6+i+2); L.append((at,s16(W(p4+i)),s16(W(p4+i+2)),32 if sz&0xff else 16))
        if sz&0x8000: return L
    return None
def draw(L,vram,cg):
    x0=min(l[1] for l in L); y0=min(l[2] for l in L); x1=max(l[1]+l[3] for l in L); y1=max(l[2]+l[3] for l in L)
    if x1-x0>400 or y1-y0>400: return None
    img=np.zeros((y1-y0,x1-x0,4),np.uint8)
    for at,dx,dy,sz in reversed(L):
        nm=at&0x1ff; pal=(at>>9)&7; hf=(at>>14)&1; vf=(at>>15)&1; m=sz//8
        pal4=np.array([(*rgb555(cg[128+pal*16+k]),255) for k in range(16)],np.uint8)
        for ty in range(m):
            for tx in range(m):
                sx=m-1-tx if hf else tx; sy=m-1-ty if vf else ty
                tn=(nm&0x100)|((nm+(sy<<4))&0xf0)|((nm+sx)&0x0f)
                wa=0x4000+((tn&0xff)<<4)+(0x1000 if tn&0x100 else 0); t=tile4(vram,(wa&0x7fff)*2)
                if hf: t=t[:,::-1]
                if vf: t=t[::-1]
                msk=t>0
                if msk.any():
                    blk=img[dy-y0+ty*8:dy-y0+ty*8+8, dx-x0+tx*8:dx-x0+tx*8+8]; blk[msk]=pal4[t][msk]
    a=img[...,3]>0
    if not a.any(): return None
    ys,xs=np.nonzero(a)
    return img[ys.min():ys.max()+1,xs.min():xs.max()+1],(int(-x0-xs.min()),int(-y0-ys.min()))
def tick():
    NF[0]+=1; r=R(); scene=r[0x19d0]; st=None
    for a in range(0x0854,0x1bc0,0x3a):
        h=rd16(r,a)
        if not h or (rd16(r,a+2)>>8) not in (0x82,0x84): LAB.pop(a,None); LAST.pop(a,None); continue
        if a==0x14ca: LAB[a]='player'
        elif h in KN and klass(a)=='enemy': LAB[a]='k%02X'%KN[h]
        elif klass(a) in ('fx','shot'): LAB[a]='%s_%04X'%(klass(a),h)
        elif a not in LAB: LAB[a]='obj_%04X'%h
        p4,p6=rd16(r,a+4),rd16(r,a+6)
        if p6<0x8000: key=('i',p6&0x31ff)      # 1 枚だけ（$82:8121）。反転と点滅の色は捨てる
        elif p4>=0x8000: key=('l',p4,p6)
        else: continue
        lab=LAB[a]; d=STORE.setdefault((scene,lab),{})
        if key in d: 
            d[key][2]+=1
        else:
            if key[0]=='l':
                L=plist(p4,p6)
                if not L: continue
            else: L=[(p6&0x3fff,-8,-8,16)]
            if st is None:
                st=e.em.get_state(); b=blocks(st); ppu=b['PPU']; vram=b['VRA']
                cg=struct.unpack('>256H',ppu[CG_OFF:CG_OFF+512]); oam=ppu[OAM_OFF:OAM_OFF+512]
                otiles=set((oam[i*4+2],oam[i*4+3]&1) for i in range(128) if ((oam[i*4+1]+1)&0xff)<224)
            # 画面に本当に出ているかを、最初のタイルで確かめる
            if not any(((l[0]&0xff),(l[0]>>8)&1) in otiles for l in L[:3]): continue
            res=draw(L,vram,cg)
            if res is None: continue
            d[key]=[res[0],res[1],1,len(d)]
        if LAST.get(a)!=key:
            LAST[a]=key; s=SEQ.setdefault((scene,lab),[])
            if len(s)<600: s.append(key)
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
    pickle.dump((STORE,SEQ),open(os.environ.get('CAPDIR','cap2')+'/%s.pkl'%name,'wb'))
    print('保存',name,sum(len(v) for v in STORE.values()),'コマ',len(STORE),'種類')
