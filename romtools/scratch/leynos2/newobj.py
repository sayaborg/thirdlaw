"""物体 113〜299 に出た物を、動きの処理（＋4）ごとに数え、撃った物（いちばん近い 81〜112）と出た時を書く。python3 newobj.py 状態 N [キー]"""
import sys, math, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
keys=sys.argv[3].split(',') if len(sys.argv)>3 else []
prev={n:L(OT+120*n+4) for n in range(113,300)}; c=collections.defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step(keys)
    for n in range(113,300):
        w=L(OT+120*n+4)
        if w and w!=prev[n]:
            x,y=pos(n); cand=[(math.hypot(x-pos(m)[0],y-pos(m)[1]),m) for m in range(81,113) if L(OT+120*m+4) not in (0,0x06034FB8)]
            d,m=min(cand) if cand else (999,-1)
            c[('%08X'%w,'%08X'%L(OT+120*n),m)].append((f, round(math.hypot(s16(e.peek16(OT+120*n+0x10))/16, s16(e.peek16(OT+120*n+0x12))/16),2)))
        prev[n]=w
for k,v in sorted(c.items(), key=lambda kv:-len(kv[1])): print(k, len(v), v[:10])
