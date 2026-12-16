# ヴァルケン：状態ごとの処理落ち。時計 $19C2 と、物の数え（+12）が進まないフレームを数える
import sys,os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
N=int(sys.argv[1])
e=Emu('v')
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read())
    r=e.ram()[0x7e0000]; w=lambda a: r[a]|r[a+1]<<8
    pc=None; po=None; ic=io=0; nobj=0
    for f in range(N):
        e.step([]); r=e.ram()[0x7e0000]
        c=w(0x19C2)
        objs=tuple(w(a+0x12) for a in range(0x600,0x1A00,2) if w(a+2) in (0x8283,0x8483))
        if pc is not None:
            ic+= c==pc
            if objs and po and len(objs)==len(po): io+= objs==po
        pc=c; po=objs; nobj=max(nobj,len(objs))
    print(st,'時計が進まない',ic,'物の数えが全部止まる',io,'/',N-1,'物の数',nobj,flush=True)
