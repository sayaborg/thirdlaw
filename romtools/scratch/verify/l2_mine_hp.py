"""検証 80：l2_mine_fire.py と同じに地雷を自機に触れさせ、128 f からは耐久力を戻さずに毎 f 書く（火の傷の実測）。"""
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
    if f<128: W16(0x060189A8,700)
    elif f<200: print('hp', f-130, s16(e.peek16(0x060189A8)))
    a=OT+120*mine
    if not done and L32(a+4)==0x060A034C:
        d=400-32*(f//10); W16(a+0x20,e.peek16(ME+0x20)); W16(a+0x22,s16(e.peek16(ME+0x22))+d)
    else: done=True
    e.step([])
    if False:
        for s in range(81,300):
            b=OT+120*s; br=L32(b+4)
            if prev.get(s)!=br and (br in (0x06036A84,0x06036D70) or (br==0x06036C04 and prev.get(s)!=0x06036A84)) and abs(s16(e.peek16(b+0x22))-16384)<640: print(f,'枠',s,'%08X'%(prev.get(s) or 0),'→','%08X'%br,(s16(e.peek16(b+0x20))-16384)/16,(s16(e.peek16(b+0x22))-16384)/16, 'r11+6 %02X'%e.peek8(b+8+6), 'vx',s16(e.peek16(b+8+8)))
            prev[s]=br
    if f>215: break
