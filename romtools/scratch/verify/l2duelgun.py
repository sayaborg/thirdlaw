# レイノス2 の原作 ROM（エミュレーター）：任務 3 の相手を、武器を替えて同じ簡単な操縦（100 px より遠ければ相手の方へ歩く・近ければ相手を向いて止まる・撃ち続ける）で倒すまでの f と、相手の横の動き（検証 616 章。試作は duelgun_proto.js）。使い方：python3 l2duelgun.py 番号[,…] [状態 l2_duel_m3_r1]
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; st = (sys.argv[2] if len(sys.argv) > 2 else 'l2_duel_m3_r1') + '.st'; P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); L = lambda a: P(a) << 16 | P(a + 2); S = lambda v: v - 65536 if v > 32767 else v
OT = 0x06018824
for k in map(int, sys.argv[1].split(',')):
    W.load(st); e.run(2); W.setslot(2, k); e.run(4); T = [n for n in range(81, 113) if 0x060A0000 <= L(OT + 120 * n + 4) < 0x060C0000 and 0 < P(OT + 120 * n + 0x1C) < 0x7000]
    if not T: print(k, '相手がいない'); continue
    t = OT + 120 * max(T, key=lambda n: P(OT + 120 * n + 0x1C)); h0 = P(t + 0x1C); f = q = 0; hit = 0; last = h0; D = []; h = h0; kind = L(t + 4)
    while f < 1800 and q < 4000:
        q += 1; tk = P(0x06018A58); e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
        if tk & 1 and tk >> 8: e.step(['A'] if q % 16 < 4 else []); continue
        dx = S(P(t + 0x20)) / 16 - 1024; dx = dx if abs(dx) < 1024 else dx % 4096 - 0; b = ['RIGHT' if dx > 0 else 'LEFT'] if abs(dx) > 100 or f % 30 < 2 else []; e.step(b + ['B']); f += 1; h = P(t + 0x1C)
        if h != last and h < last: hit += 1
        last = h; D.append(dx)
        if h == 0 or h > 0x7000 or L(t + 4) == 0: break
    print(k, W.N.get(str(k)), '相手 %08X 耐久 %d' % (kind, h0), '倒すまで %d f' % f if h == 0 or h > 0x7000 else '残り %d' % h, '傷の回数', hit, '相手との横の差 60 f ごと', [round(d) for d in D[::60]][:20], flush=True)
