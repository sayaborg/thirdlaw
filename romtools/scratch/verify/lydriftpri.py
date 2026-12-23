# レイノス 7b：艦が出す浮く砲台 $5A34 の絵の印（枠 ＋4 のビット 15＝優先）が、出てから何 f で手前に変わるか（検証 413 章）
# 使い方：python3 romtools/scratch/verify/lydriftpri.py [状態 st_scene7b] [f の数] [画面を置く所]
import sys; sys.path[:0]=['romtools']
import numpy as np
from PIL import Image
from leynos_watch import emu,mem,w16,s16,D,SLOTS
st=sys.argv[1] if len(sys.argv)>1 else 'st_scene7b'; N=int(sys.argv[2]) if len(sys.argv)>2 else 1200; OUT=sys.argv[3] if len(sys.argv)>3 else None
e=emu(); e.load(open(D+st+'.bin','rb').read()); L={}; n=0
for f in range(N):
    e.data.memory.assign(0xFFB044,'|u1',16); e.step([]); m=mem(e)
    for a in SLOTS:
        h=w16(m,a)
        if h in (0x5A34,0x5A4A):
            k=(h,w16(m,a+4)>>15); p=L.get(a)
            if h==0x5A34 and (p is None or p[0]!=0x5A34): L[a]=p=None; t0=f
            if p!=k:
                print('f',f,'枠 %X'%a,'処理 %04X'%h,'優先',k[1],'画面',s16(w16(m,a+12)),s16(w16(m,a+8)),'出てから',f-t0 if 't0' in globals() else '?'); n+=1; L[a]=k
                if OUT and n<8: Image.fromarray(np.array(e.em.get_screen())).save('%s/dr%d.png'%(OUT,f))
            if OUT and n<8 and h==0x5A34 and (f-t0)%16==8: Image.fromarray(np.array(e.em.get_screen())).save('%s/dr%d.png'%(OUT,f))
        elif a in L: L.pop(a)
    if n>9: break
