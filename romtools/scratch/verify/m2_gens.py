"""検証 74：任務 2 の基地の中で、敵を出す物（種類 15 $060A8F20・17 $060A90B0・18 $060A920C）が子を出すかを数える（実）。
自機の耐久力を毎 f 戻し、動かずに撃たない。物 81〜159 の処理の番地を毎 f 見て、新しく現れた子（$060A05D4・$060A1D50・$060A862C の組）と、その時の $0602F9CF（出した数）を書く。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
OT = 0x06018824
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
KIDS = {'05D4': (0x060A05D4, 0x060A08FF), '1D50': (0x060A1D50, 0x060A2BB3), '862C': (0x060A862C, 0x060A8F1F)}
def kind(h):
    for k, (a, b) in KIDS.items():
        if a <= h <= b: return k
W.load(sys.argv[1] if len(sys.argv) > 1 else 'l2_m2_base.st'); e.run(1)
prev = {}
for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 3000):
    W16(0x060189A8, 700); e.step([])
    cur = {}
    for s in range(81, 160):
        h = L32(OT + 120 * s + 4); k = kind(h) if 0 < h < 0x80000000 else None
        if k: cur[s] = k
    for s, k in cur.items():
        if prev.get(s) != k: print(f, '枠', s, '子', k, '出した数 $0602F9CF', e.peek8(0x0602F9CF), flush=True)
    prev = cur
