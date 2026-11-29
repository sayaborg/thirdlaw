# 画面に出たスプライトを 1 枚ずつ（16×16 か 32×32 の「部品」）集める。関節で描く機体の部品、回る弾、隔壁の 1 段はこれで取れる。
# 使い方: python3 capture3.py 名前 台本.py [引数…]
import sys, runpy, pickle, json, struct, numpy as np
import inject
from inject import e, R, rd16
from snesgfx import blocks, tile4, rgb555, SIZES, CG_OFF, OAM_OFF
def s16(v): return v-65536 if v>=32768 else v
KN={}
for kk,v in json.load(open('scenes/kinds.json')).items():
    for t in v['templates']: KN.setdefault(t['handler'],int(kk))
CELLS={}; LAB={}; NF=[0]; TPAL={}; VSNAP={}
def klass(a):
    if a==0x14ca or 0x1504<=a<0x1578: return 'player'
    if 0x1578<=a<0x1800: return 'enemy'
    if 0x1286<=a<0x14ca: return 'shot'
    return 'fx'
def tick():
    NF[0]+=1; r=R(); objs=[]
    for a in range(0x0854,0x1bc0,0x3a):
        h=rd16(r,a)
        if not h or (rd16(r,a+2)>>8) not in (0x82,0x84): LAB.pop(a,None); continue
        if klass(a)=='player': LAB[a]='player'
        elif h in KN and klass(a)=='enemy': LAB[a]='k%02X'%KN[h]
        elif a not in LAB: LAB[a]='%s_%04X'%({'enemy':'obj'}.get(klass(a),klass(a)),h)
        objs.append((LAB[a],s16(rd16(r,a+0x22)),s16(rd16(r,a+0x26))))
    if NF[0]%2: return
    st=e.em.get_state(); b=blocks(st); ppu=b['PPU']; vram=b['VRA']; scene=r[0x19d0]
    cg=struct.unpack('>256H',ppu[CG_OFF:CG_OFF+512]); oam=ppu[OAM_OFF:OAM_OFF+544]
    if NF[0]%600==0 or scene not in VSNAP: VSNAP[scene]=(bytes(vram[0x8000:0x10000]),cg)
    dialog=(r[0x3ce]!=64)
    for i in range(128):
        x,y,t,at=oam[i*4:i*4+4]; hb=(oam[512+i//4]>>((i%4)*2))&3
        x|=(hb&1)<<8
        if x>=256: x-=512
        sz=SIZES[3][hb>>1]; y0=(y+1)&0xff
        if y0>=224 or x<=-sz: continue
        nm=t|((at&1)<<8); pal=(at>>1)&7; hf=(at>>6)&1; vf=(at>>7)&1
        m=sz//8; addrs=[]
        for ty in range(m):
            for tx in range(m):
                tn=(nm&0x100)|((nm+(ty<<4))&0xf0)|((nm+tx)&0x0f)
                wa=0x4000+((tn&0xff)<<4)+(0x1000 if tn&0x100 else 0); addrs.append((wa&0x7fff)*2)
        raw=b''.join(vram[a:a+32] for a in addrs)
        key=(scene,pal,sz,hash(raw)); c=CELLS.get(key)
        if c is None:
            if not any(raw): continue
            img=np.zeros((sz,sz,4),np.uint8)
            pal4=np.array([(*rgb555(cg[128+pal*16+k]),255) for k in range(16)],np.uint8)
            for j,a in enumerate(addrs):
                ty,tx=divmod(j,m); tl=tile4(vram,a); msk=tl>0
                img[ty*8:ty*8+8,tx*8:tx*8+8][msk]=pal4[tl][msk]
            c=CELLS[key]=[img,0,{},nm]
        c[1]+=1
        cx,cy=x+sz/2,y0+sz/2; best=None
        if dialog and x<56 and y0>=150: lab='portrait'
        else:
            for lab_,ox,oy in objs:
                d=(ox-cx)**2+(oy-cy)**2
                if d<56*56 and (best is None or d<best[0]): best=(d,lab_)
            lab=best[1] if best else 'none'
        c[2][lab]=c[2].get(lab,0)+1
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
    pickle.dump((CELLS,VSNAP),open('cap3/%s.pkl'%name,'wb')); print('保存',name,len(CELLS),'部品')
