"""検証 267：任務 6 の台本の段 $06037458（中心 ≥ 0x18000＝世界の横 5120 px）が味方 12〜18 の物＋50 に 1 を書いたあと、
その味方が遠くで消えるか（実）。引数：状態 フレーム数。自機は右へ歩いて撃つ（耐久は毎 f 戻す）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
OT = 0x06018824
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def S16(a): v = e.peek16(a); return v - 65536 if v & 0x8000 else v
W.load(sys.argv[1]); e.run(1)
prev = None
for f in range(int(sys.argv[2])):
    W16(0x060189A8, 700)
    e.step(['RIGHT'] + (['B'] if f % 2 == 0 else []))
    al = tuple((k, hex(L32(OT + 120 * k + 4)), e.peek8(OT + 120 * k + 50)) for k in range(12, 19))
    s = (hex(L32(0x0601FDB8)), e.peek8(0x06018A58), al)
    if s != prev or f % 500 == 0:
        print(f, 'step', s[0], 'msg', s[1], 'cx', L32(0x0602F954) / 16 - 1024,
              [(k, h, fl, (S16(OT + 120 * k + 32) - S16(0x06018824 + 120 * 3 + 32)) // 16) for k, h, fl in al if h != '0x0'])
    prev = s
