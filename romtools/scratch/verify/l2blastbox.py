# レイノス2：誘導弾の爆発の段 $06036C04 が、どの枠に居て、撃たれる箱の表（物の ＋76）を持つかを数える（検証 569 章）。l2_duel_m3_r1 を 2400 f
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); OT=0x06018824; w=e.peek16; L=lambda a:w(a)<<16|w(a+2)
e.load(open('/home/claude/rom/saturn_save/l2_duel_m3_r1.st','rb').read()); e.run(1); C=collections.Counter()
for f in range(2400):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,188)
    e.step((['START'] if w(0x06018A58) and f%16<2 else [])+(['RIGHT'] if f%180<90 else ['LEFT']))
    for n in range(4,300):
        h=L(OT+120*n+4)
        if h in (0x06036C04,0x06036F58,0x06036528,0x060212A8): C['%08X'%h,n//8*8,'%08X'%L(OT+120*n+76)]+=1
for k,v in C.most_common(30): print(k,v)
