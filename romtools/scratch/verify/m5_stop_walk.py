"""検証 69：任務 5 で、止めの印 $0602F9CE が立っている間の中心と、組をたどる所（実）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def LL(a): return (e.peekL16(a) << 16) | e.peekL16(a + 2)
W.load(sys.argv[1] if len(sys.argv) > 1 else 'l2_play_m5c_3000.st'); e.run(1); W.setslot(2, 27)
prev = None
for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 6000):
    W16(0x060189A8, 700)
    e.step(['LEFT'] + (['B'] if f % 2 == 0 else []) + (['C'] if f % 30 == 0 else []))
    p = L32(0x0602F95C)
    s = (e.peek8(0x0602F9CE), e.peek8(0x06018A58), hex(LL(0x2DC000)), hex(L32(0x06036FF4 + 0) if 0 else 0))
    if s != prev or f % 500 == 0:
        print(f, 'stop', s[0], 'msg', s[1], 'zone', s[2], 'cx', L32(0x0602F954) / 16 - 1024, 'key', LL(p) / 16 - 1024 if 0x200000 <= p < 0x300000 else None)
    prev = s
