# レイノス2：込め直しの途中で控えへ下げた武器は、弾が戻るか（検証 638 章）。使い方：python3 -W ignore romtools/scratch/verify/l2pausereload.py [1：控えへ下げて、またもどす]
import sys; sys.path.insert(0,'romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m1_12000.st','rb').read()); e.run(30)
def s(n): return [e.peek16(0x60FB600+64*n+k) for k in (8,10,12,14,16,18)]
def press(k): e.run(6,[k]); e.run(50)
for k in ['START','B','DOWN','B','DOWN','RIGHT','B','START','START']: press(k)   # MG と ASR を入れかえ
e.poke8(0x60FB600+8,0); e.poke8(0x60FB600+9,1)   # SG-V20 の残りを 1 に
print('選ぶ前',e.peek8(0x60FB7E7),s(0),s(5))
e.run(6,['Y']); e.run(30); print('Y',e.peek8(0x60FB7E7),s(0))
swap=len(sys.argv)>1
for i in range(3):
    e.run(4,['Y']); e.run(6); print('撃つ',i,e.peek8(0x60FB7E7),s(0))
if swap:
    for k in ['START','B','B','DOWN','DOWN','B','START']: press(k); print(k,[e.peek8(0x60FB7E0+k2) for k2 in range(12)])
    e.run(6,['START'])
for i in range(12): e.run(20); print(i*20+20,s(0),end=' ')
if swap:
    print()
    for k in ['START','B','B','DOWN','DOWN','B','START','START']: press(k)
    print('もどした',[e.peek8(0x60FB7E0+k2) for k2 in range(12)])
    for i in range(8): e.run(20); print(i*20+20,s(0),end=' ')
    e.run(6,['Y']); print('選んだ')
    for i in range(8): e.run(20); print(i*20+20,s(0),end=' ')
