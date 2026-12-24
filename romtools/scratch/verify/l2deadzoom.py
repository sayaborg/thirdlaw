"""検証 553：自機がやられた f からの倍率と目標（実）。倒し方：耐久に 0 を書く（既定）か、耐久を 1 にして敵の攻撃で倒す（hit）。python3 l2deadzoom.py 状態 [枠 2 に入れる武器] [hit] """
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; st = sys.argv[1]; k = next((int(a) for a in sys.argv[2:] if a.isdigit()), 0); hit = 'hit' in sys.argv
W.load(st + '.st'); e.run(2)
if k: W.setslot(2, k)
for f in range(120): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(['B'] if f < 3 else [])
n = 0; e.poke8(0x060189A8, 0); e.poke8(0x060189A9, 1 if hit else 0)
while hit and e.peek16(0x060189A8) == 1 and n < 1500: e.poke8(0x060189A9, 1); e.step([]); n += 1
o = []
for f in range(100):
    if f in (0, 1, 2, 5, 10, 20, 40, 60, 99): o.append('f%d %d→%d' % (f, e.peek16(0x06018A14), e.peek16(0x060202F8)))
    e.step([])
print(st, '武器', k or 'そのまま', '攻撃で（%d f 待った。耐久 %d）' % (n, W.s16(e.peek16(0x060189A8))) if hit else '書いて', '倍率→目標', ' / '.join(o), flush=True)
