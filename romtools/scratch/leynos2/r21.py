"""任務 6 の人型の機体（$060A37A4、coverage R21）が跳ぶ間の縦の速さ（＋0x12、1/16 px/f）の毎フレームの変わり（重さ）を見る。python3 r21.py l2_m6_37a4.st 3000
（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
who=None; prev=None; dv=collections.Counter(); seq=[]; pb=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    if who is None:
        for n in range(81,113):
            if 0x060A37A4<=L(OT+120*n)<=0x060A3FFF or L(OT+120*n+4)==0x060A37A4: who=n; print('物',n,'%08X'%L(OT+120*n)); break
        continue
    a=OT+120*who; vy=s16(e.peek16(a+0x12)); vx=s16(e.peek16(a+0x10)); b=L(a)&0xFFFF
    if b!=pb: seq.append((f,'%04X'%b,vx,vy)); pb=b
    if prev is not None and vy!=prev[1]: dv[(vy-prev[1],'%04X'%b)]+=1
    prev=(vx,vy)
print('縦の速さの変わり（1/16 px/f、処理）',dv.most_common(12))
print('処理の移り',seq[:40])
