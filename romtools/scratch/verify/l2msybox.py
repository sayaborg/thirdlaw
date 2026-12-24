"""自機の誘導弾が撃ち落とされる箱（実）：全部の誘導弾の武器（種類 24・25・26・35）を 1 番の枠で撃ち、物 b＋76 の指す表（中心の横・半幅・中心の縦・半幅。1/16 px）を読む。
  python3 romtools/scratch/verify/l2msybox.py [状態=l2_m1_enemy.st]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; st = sys.argv[1] if len(sys.argv) > 1 else 'l2_m1_enemy.st'; u32 = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
for k in sorted(W.R, key=int):
    kind = W.R[k][0] >> 8, W.R[k][0] & 255
    W.load(st); e.run(2); W.setslot(1, int(k)); e.run(10); got = {}
    old = {n for n in range(20, 33) if u32(W.OT + 120 * n + 4)}
    for f in range(8):
        e.step(['X'] if f < 2 else [])
        for n in range(20, 33):
            b = W.OT + 120 * n; h = u32(b + 4); p = u32(b + 76)
            if n not in old and h == 0x06021AF0: got[(hex(p), tuple(W.s16(e.peek16(p + 2 * i)) / 16 for i in range(4)) if p else None, e.peek16(b + 0x1C))] = n
    if got: print(k, 'バイト 0・1', kind, list(got), flush=True)
