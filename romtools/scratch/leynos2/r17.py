"""任務 5・6 の艦（coverage R17）：自機を下へ動かして、艦の絵の所で止まるか（通りぬけるか）を見る。python3 r17.py l2_play_m5_3000.st 600 DOWN
自機の位置は $06018960 の ＋9C（横 32 ビット）・＋A2（縦。1/16 px）（leynos2_m2_top.py と同じ）。（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
P=0x06018960
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
s16=lambda v: v-65536 if v>=32768 else v
x=lambda: ((e.peek16(P+0x9C)<<16)|e.peek16(P+0x9E))/16
y=lambda: s16(e.peek16(P+0xA2))/16
keys=sys.argv[3].split('+')
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(keys)
    if f%30==0: print(f,'自機 横 %.1f 縦 %.1f'%(x(),y()))
# 画面の限界（$060202E0 から 左・右・上・下。32 ビット、1/16 px、＋1024 の系。解析 14）
L32=lambda a: ((e.peek16(a)<<16)|e.peek16(a+2))
print('限界（左・右・上・下 px）',[L32(0x060202E0+4*i)/16-1024 for i in range(4)])
