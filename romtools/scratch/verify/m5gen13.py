"""レイノス2 任務 5：l2_play_m5c_3000 から左へ進み、種類 13（$060A0060 → $060A00A4）が出た f と、その r10＋15（待ちのバイト）、
枠 81〜84 に種類 8（$060A013C）が入った f を並べる（始めの待ちを見る）。python3 m5gen13.py 8000（検証 182 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_play_m5c_3000.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
born=None; prev={}; n13=None
for f in range(int(sys.argv[1])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(['LEFT','B'] if f%8<4 else ['LEFT'])
    if n13 is None:
        for n in range(1,113):
            h=L(OT+120*n+4)
            if h in (0x060A0060,0x060A00A4): n13=n; born=f; print(f,'種類 13 が物',n,'%08X'%h,'待ちのバイト',e.peek8(OT+120*n-36+15)); break
    else:
        b=e.peek8(OT+120*n13-36+15)
        if f-born<3 or b in (0,128): print(f,'f 後',f-born,'待ちのバイト',b)
    for n in range(81,85):
        h=L(OT+120*n+4)
        if h!=prev.get(n) and h==0x060A013C and born is not None: print(f,'枠',n,'に種類 8（出てから',f-born,'f）')
        prev[n]=h
    if born is not None and f-born>700: break
