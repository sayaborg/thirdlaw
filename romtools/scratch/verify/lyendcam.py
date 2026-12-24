# レイノス：成功（$B750=1）・失敗（$B74C=1）・やられた時に、右を押し続けて、自機の画面の位置と背景のずれを 8 f ごとに見る（検証 566 章）。使い方：python3 lyendcam.py ok|fail|dead 状態…
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,D
import numpy as np
e=emu(); s16=lambda v:v-65536 if v>32767 else v; U=lambda a:w16(mem(e),a)&65535
def shift(a,b):   # 上の 40〜120 行で、背景の横のずれ
    return min((np.abs(a[40:120,40:280]-np.roll(b,k,1)[40:120,40:280]).mean(),k) for k in range(-36,37))
for st in sys.argv[2:]:
    e.load(open(D+st+'.bin','rb').read())
    for f in range(60): e.data.memory.assign(0xFFB044,'|u1',16); e.step(['RIGHT'])
    pre=None; tot=0; o=[]; al=None
    for f in range(200):
        if sys.argv[1]!='dead': e.data.memory.assign(0xFFB044,'|u1',16)
        if f==16: a,v=dict(ok=(0xB750,1),fail=(0xB74C,1),dead=(0xB044,0xFF))[sys.argv[1]]; e.data.memory.assign(0xFF0000+a,'>u2' if a!=0xB044 else '|u1',v)
        e.step(['RIGHT'])
        if f%8==0:
            g=np.asarray(e.em.get_screen())[:,:,:3].astype(int).mean(2)
            if pre is not None: d=shift(g,pre); tot+=d[1] if d[0]<30 else 0; o.append('%d:%04X(%d,%d)背景%+d'%(f-16,U(0xB030),s16(U(0xB03C)),s16(U(0xB038)),-d[1]))
            pre=g
    print(sys.argv[1],st,*o,'仕事 %04X%04X'%(U(0x8000),U(0x8002)),flush=True)
