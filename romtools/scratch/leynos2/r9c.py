"""R9 の宙の段（$060A6958）の縦横の速さと向き、移る条件を毎フレーム記録する。python3 r9c.py l2_m2_base.st 6000
（レイノス2 解析 56 の 3.1。速さは 1/16 px/f、＋0x0E が向きの印（bit0＝左向き）、r10＋16＝entry−20 が宙の残り時間）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
who=None; pb=None; runs=[]; cur=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    if who is None:
        for n in range(81,113):
            if L(OT+120*n+4)==0x060A5D58 or 0x060A5D58<=L(OT+120*n)<=0x060A7000: who=n; print('物',n); break
        if who is None: continue
    a=OT+120*who; b=L(a)&0xFFFF
    vx,vy=s16(e.peek16(a+0x10)),s16(e.peek16(a+0x12)); fl=e.peek8(a+0x0E)&1; t=s16(e.peek16(a-20)); y=s16(e.peek16(a+0x22))/16; py=e.peek16(0x06018960+0xA2)/16
    if b in (0x6838,0x6958,0x6880):
        if cur is None: cur=[]
        cur.append((f,'%04X'%b,vx,vy,fl,t,y,py))
    elif cur: runs.append(cur); cur=None
for r in runs[:6]:
    print('--- 跳び',r[0][0],'から',len(r),'f')
    pb=None
    for i,x in enumerate(r):
        if x[1]!=pb or i%16==0 or i==len(r)-1: print(x)
        pb=x[1]
