"""検証 79：任務 4 の緑の爆弾の地雷（$060A034C。l2_m4_r4c では枠 118）を自機の横へ運び、縦を 400 から 10 f ごとに 32/16 px ずつ下げて触れさせる。
触れたあとに出る火（$06036A84、すぐ $06036C04 に移る）と広がる物（$06036D70）を、自機からの位置（px）と f で書く（実）。  python3 l2_mine_fire.py"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", ".."))
import leynos2_weapon_fire as W
e=W.e; OT=0x06018824; ME=OT+360
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): v &= 0xFFFF; e.poke8(a, v >> 8); e.poke8(a + 1, v & 255)
s16 = lambda v: v - 65536 if v >= 32768 else v
W.load('l2_m4_r4c.st'); e.run(1)
prev={}; mine=118; done=False
for f in range(200):
    W16(0x060189A8,700)
    a=OT+120*mine
    if not done and L32(a+4)==0x060A034C:
        d=400-32*(f//10); W16(a+0x20,e.peek16(ME+0x20)); W16(a+0x22,s16(e.peek16(ME+0x22))+d)
    else: done=True
    e.step([])
    if f>=129:
        for s in range(81,300):
            b=OT+120*s; br=L32(b+4)
            if prev.get(s)!=br and (br in (0x06036A84,0x06036D70) or (br==0x06036C04 and prev.get(s)!=0x06036A84)) and abs(s16(e.peek16(b+0x22))-16384)<640: print(f,'枠',s,'%08X'%(prev.get(s) or 0),'→','%08X'%br,(s16(e.peek16(b+0x20))-16384)/16,(s16(e.peek16(b+0x22))-16384)/16, 'r11+6 %02X'%e.peek8(b+8+6), 'vx',s16(e.peek16(b+8+8)))
            prev[s]=br
    if f>215: break
