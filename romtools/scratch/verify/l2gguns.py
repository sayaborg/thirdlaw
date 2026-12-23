"""試作 446：レイノス2 の G-SONIC（8）・G-SHOT（9）・G-CANNON（10）が、近くの敵にどう当たるか。枠 2 に入れて 1 回撃ち、敵 1 体を自機の前に置き続けて、耐久の減りと弾の寿命を毎 f 書く。
  python3 romtools/scratch/verify/l2gguns.py 武器の番号 前へ何 px [フレーム]   （状態 l2_run_m4_12000.st。敵の耐久は 20000 に書きかえる）"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; k = int(sys.argv[1]); D = int(sys.argv[2]); P = lambda n: W.OT + 120 * n; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
W.load('l2_run_m4_12000.st'); e.run(2); W.setslot(2, k); e.run(10)
en = [n for n in range(81, 113) if u(P(n) + 4) not in (0, 0x06034FB8)]; print('敵', [(n, '%08X' % u(P(n) + 4), W.s16(e.peek16(P(n) + 32)) / 16, W.s16(e.peek16(P(n) + 34)) / 16) for n in en]); T = en[0]; x0 = None; seen = set(); y = None
for n in en: P16(P(n) + 0x1C, 20000)
hp = 20000
for f in range(int(sys.argv[3]) if len(sys.argv) > 3 else 60):
    e.step(['B'] if f < 2 else [])
    sh = [n for n in range(33, 81) if u(P(n) + 4) == 0x06021AF0]
    for n in sh:
        if n not in seen:
            seen.add(n)
            if x0 is None: x0, y = e.peek16(P(n) + 32), e.peek16(P(n) + 34); print('f', f, '弾', len(sh))
    if x0 is not None: P16(P(T) + 32, (x0 + D * 16) & 65535); P16(P(T) + 34, y)
    q = e.peek16(P(T) + 0x1C)
    if q != hp: print('  f', f, '減', hp - q, '無敵', e.peek8(P(T) + 12), '弾の残り', len(sh)); hp = q
