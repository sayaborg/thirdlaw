# レイノス：やられた自機の速さ（＋1E 横・＋22 縦）と位置を 8 f ごとに。歩き・昇り・落ちの途中で倒す（検証 566 章）。使い方：python3 lydeadmove.py 状態…
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,D
e=emu(); s16=lambda v:v-65536 if v>32767 else v
for st in sys.argv[1:]:
    for name,seq in (('立ち',[([],60)]),('歩き',[(['RIGHT'],60)]),('昇り',[(['RIGHT'],20),(['B','RIGHT'],12)]),('昇り長く',[(['B'],30)]),('落ち',[(['B','RIGHT'],30),(['RIGHT'],25)])):
        e.load(open(D+st+'.bin','rb').read())
        for k,n in seq:
            for _ in range(n): e.data.memory.assign(0xFFB044,'|u1',16); e.step(k)
        o=[]; pre='%04X'%(w16(mem(e),0xB030)&65535)
        for f in range(84):
            e.data.memory.assign(0xFFB044,'|u1',0xFF) if f<3 else None; e.step([]); m=mem(e); u=lambda a:s16(w16(m,a)&65535)+(w16(m,a+2)&65535)/65536
            if f%8==0 or f in(1,2,79,80): o.append('%d:(%d,%d)速%.2f,%.2f'%(f,u(0xB03C),u(0xB038),u(0xB04E),u(0xB052)))
        print(st,name,pre,*o,flush=True)
