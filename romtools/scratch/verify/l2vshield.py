"""試作 447：レイノス2 の V-SHIELD（行 4）と S-COBRA（行 7）。枠 2 に入れて動かし、力（gbr＋160 の番地は $06 側で探す）・耐久・装甲の係数 $06025294・自機の物の弾を毎 f 書く。
  python3 romtools/scratch/verify/l2vshield.py 行 状態 フレーム 押す f の一覧(,) [離す f]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; k = int(sys.argv[1]); P = lambda n: W.OT + 120 * n; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
W.load(sys.argv[2]); e.run(2); W.setslot(2, k); e.run(10)
on = [int(v) for v in sys.argv[4].split(',')]; L = int(sys.argv[5]) if len(sys.argv) > 5 else 2; old = None; seen = {}
for f in range(int(sys.argv[3])):
    e.step(['B'] if any(0 <= f - s < L for s in on) else [])
    ar = [u(0x06025294 + 4 * i) for i in range(6)]; now = (tuple('%X' % a for a in ar), W.slot(2)[4], W.slot(2)[9])
    if old is None or now != old: print('f', f, '装甲', now[0], '数', now[1:]) if old is None or now[0] != old[0] or f % 20 == 0 else None; old = now
    for n in range(0, 252):
        h = u(P(n) + 4)
        if h != seen.get(n, 0) and f > 0 and (0x06034000 <= h < 0x06036000 or 0x06021000 <= h < 0x06023000): print('  f', f, '物', n, '%08X' % h, W.s16(e.peek16(P(n) + 32)) / 16, W.s16(e.peek16(P(n) + 34)) / 16, 'v', W.s16(e.peek16(P(n) + 0x16)) / 16, W.s16(e.peek16(P(n) + 0x18)) / 16)
        seen[n] = h
