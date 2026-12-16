"""任務 2 の最後の敵（$060A5D58、coverage R9）のふだんの動き：考える処理の移りと速さ（＋0x10・＋0x12、1/16 px/f）、位置（自機からの相対 ＋0x20・＋0x22）。python3 r9.py l2_m2_base.st 3000
（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
who=None; pb=None; seq=[]; vs=collections.Counter(); P=0x06018960
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    if who is None:
        for n in range(81,113):
            if 0x060A5D58<=L(OT+120*n)<=0x060A6300 or L(OT+120*n+4)==0x060A5D58: who=n; print('物',n); break
        if who is None: continue
    a=OT+120*who; b=L(a)&0xFFFF; v=(s16(e.peek16(a+0x10)),s16(e.peek16(a+0x12)))
    x=(s16(e.peek16(a+0x20))-1024*16)/16+ s16(e.peek16(P+0x20))/16 if False else None
    if b!=pb: seq.append((f,'%04X'%b,v)); pb=b
    vs[(('%04X'%b),v)]+=1
print('移り',seq[:60]); print('速さ（状態ごと）',vs.most_common(14))
