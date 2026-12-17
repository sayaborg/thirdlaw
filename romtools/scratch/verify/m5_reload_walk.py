"""検証 69：任務 5 の区域の読みこみで、組をたどる所と中心がどうなるか（実）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def LL(a): return (e.peekL16(a) << 16) | e.peekL16(a + 2)
def head(): return LL(0x2DC000)
def px(v): return v / 16 - 1024
def st():
    p = L32(0x0602F95C)
    key = LL(p) if 0x200000 <= p < 0x300000 else None
    return dict(cx=px(L32(0x0602F954)), cy=px(L32(0x0602F958)), stop=e.peek8(0x0602F9CE), ptr=hex(p),
                key=None if key is None else px(key), hd=hex(head()), h4=hex(LL(0x2DC004)), msg=e.peek16(0x06018A58), req=e.peek8(0x0602F9CB))
W.load('l2_play_m5c_3000.st'); e.run(1); W.setslot(2, 27)
prev = None
for f in range(1400):
    W16(0x060189A8, 700)
    e.step(['LEFT'] + (['B'] if f % 2 == 0 else []))
    s = st()
    k = (s['stop'], s['ptr'], s['hd'], s['msg'], s['req'])
    if k != prev or f % 100 == 0: print(f, s)
    prev = k
