# 設計の見直し 105：任務 7 の QZ の誘導弾が、枠 113〜127 をどう埋めるか（f:＋新しく出た数/埋まっている枠の数）。使い方：python3 l2qzmslslot.py 状態.st f 数
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
e.load(open(sys.argv[1],'rb').read()); e.run(1); prev=[0]*15; run=[]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([]); h=[L(OT+120*n+4) for n in range(113,128)]
    new=[n+113 for n in range(15) if h[n]==0x06036528 and prev[n]!=0x06036528 or h[n]==0x06036454 and prev[n] not in(0x06036454,0x06036528)]
    if new: run.append((f,len(new),sum(1 for v in h if v)))
    prev=h
print(sys.argv[1]); print(' '.join('%d:+%d/%d'%r for r in run))
