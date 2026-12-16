# 背景の A 面の絵（planea.py が切り出したもの）の中で、物体の中心がどこに来るかを求める：同じ状態で画面を撮り、物体のまわりの画面の一部を、切り出した絵の中から探す
import numpy as np, sys
from PIL import Image
from leynos_stages import *
import leynos_stages as stages, leynos_planea as planea
e=stages.Emu('l'); BG='/home/claude/thirdlaw/assets/original/bg/'
def s16(v): return v-65536 if v>32767 else v
def adv(n,keys):
    for f in range(n):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(list(keys)+(['B'] if f%90<25 else [])+(['C'] if f%45<2 else []))
def find(name,state,n,keys,handlers):
    e.load(open(state,'rb').read()); e.run(1); adv(n,keys); m=mem(e); obj=None
    for a in list(range(0xB05C,0xB1E9,0x2C))+list(range(0xB3A0,0xB559,0x2C)):
        if w16(m,a) in handlers: obj=(s16(w16(m,a+0xC)),s16(w16(m,a+8)),w16(m,a)); break
    if not obj: print(name,'物体が見つからない'); return
    pa=planea.plane(e); al=pa[:,:,3]; ys,xs=np.nonzero(al); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1; cr=pa[y0:y1,x0:x1]; ch,cw=cr.shape[:2]
    scr=np.array(e.img().convert('RGB')).astype(np.int32); H,W=scr.shape[:2]; key=lambda a:(a[...,0]<<16)|(a[...,1]<<8)|a[...,2]; print('画面の色の段', sorted(set(np.unique(scr).tolist()))[:12]); scr=np.rint(scr*7/255).astype(np.int32)
    big=np.full((H+2*ch,W+2*cw),-1,np.int64); big[ch:ch+H,cw:cw+W]=key(scr)   # 画面のまわりに余白
    rng=np.random.default_rng(1); oy,ox=np.nonzero(cr[:,:,3]); sel=rng.choice(len(ox),min(400,len(ox)),replace=False); ck=key((cr[:,:,:3].astype(np.int64))//36)
    score=np.zeros((H+ch,W+cw),np.int32)   # ずれ (dy,dx)：絵の左上が画面の (dy-ch, dx-cw) に来る
    for k in sel:
        y,x=oy[k],ox[k]; score+=(big[y:y+H+ch,x:x+W+cw]==ck[y,x])
    dy,dx=np.unravel_index(score.argmax(),score.shape); top=(dx-cw,dy-ch); ax,ay=obj[0]-top[0],obj[1]-top[1]
    print(name,'物体 %04X 画面 (%d,%d)　絵の左上は画面の (%d,%d)　一致 %d/%d → 絵の中の物体の中心 (%d,%d)　絵 %dx%d'%(obj[2],obj[0],obj[1],top[0],top[1],score.max(),len(sel),ax,ay,cw,ch))
for name,state,n,keys,hs in [('s2_landing','st_s2_landed.bin',10,(),(0x46FA,0x4784)),('s2_escort','st_auto2_EA4A.bin',1500,('RIGHT',),(0x4AB6,0x4AAC)),('s3_start','st_auto3_EA56.bin',60,(),(0x49AE,)),('s3_boss','st_auto3_EA56.bin',1500,('RIGHT',),(0x5F36,)),
                          ('s6a_boss','st_auto6_EADA.bin',2600,('RIGHT',),(0x669C,)),('s7b_boss','st_scene7b.bin',400,('RIGHT',),(0x6A18,))]:
    try: find(name,state,n,keys,hs)
    except Exception as ex: print(name,'ERR',repr(ex)[:120])
