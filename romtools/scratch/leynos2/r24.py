"""倒した量の 1/4 の上乗せ（coverage R24）：自機の状態の印（$06018994 の +0 のバイト。自機は物の表の 3 番、そこは r11＋0）が、どの操作のときに 4 を持つか。python3 r24.py l2_m1_play.st
（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
s16=lambda v: v-65536 if v>=32768 else v
P=0x06018960
for name,keys,n in (('何もしない',[],60),('右へ歩く',['RIGHT'],60),('上（跳ぶ・噴く）',['UP'],40),('何もしない（落ちる）',[],60),('A',['A'],40),('B',['B'],40),('C',['C'],40),('下',['DOWN'],40),('何もしない',[],60)):
    c=collections.Counter(); ys=[]
    for f in range(n):
        e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(keys)
        b=e.peek16(0x06018994)>>8; c[(b, b&4 and 1)]+=1; ys.append(s16(e.peek16(P+0xA2))/16)
    print(name,'バイト（値, 4 が立つか）',c.most_common(4),'縦 %.1f→%.1f'%(ys[0],ys[-1]))
