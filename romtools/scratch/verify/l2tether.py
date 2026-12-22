"""検証 326：レイノス2 の敵が、画面の中心からどこまで離れられるか（ひも $06032A2C・$060329E4）を実機で見る（実）。
  python3 l2tether.py 状態 f数 処理の番地 押すキー [枠]   自機を一方へ動かし続け、その処理の物の、画面の中心（gbr＋200・202）からの差の最大と、置き直し（位置のとび）を書く"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', '..')]
import l2energy as E
e, W = E.e, E.W; OT = 0x06018824
st, N, H, K = sys.argv[1], int(sys.argv[2]), int(sys.argv[3], 16), [k for k in sys.argv[4].split('+') if k != '-']
W.load(st); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
pv = {}; big = {}; seen = {}
for f in range(N):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); e.step(K + (['A'] if f % 60 < 20 else [])); cx = cy = None
    for n in range(4, 160):
        b = OT + 120 * n
        if L(b + 4) != H: pv.pop(n, None); continue
        if cx is None: q = e.save(); cx, cy = (s16(E.gb(q, a) << 8 | E.gb(q, a + 1)) for a in (200, 202))
        x, y = s16(e.peek16(b + 0x20)), s16(e.peek16(b + 0x22)); d = ((x - cx) / 16, (y - cy) / 16); vx = s16(e.peek16(b + 0x10)) / 16
        o = big.setdefault(n, [0, 0, 0]); o[0] = max(o[0], abs(d[0])); o[1] = max(o[1], abs(d[1])); o[2] += abs(abs(d[0]) - o[0]) < 1
        if n in pv and max(abs(d[1] - pv[n][1]), abs(d[0] - pv[n][0])) > 60: print(f, '枠', n, 'とび', pv[n], '→', d)
        if n not in seen: print(f, '枠', n, '初めて', d, '段 %08X' % L(b), '放す印 r9＋6', e.peek8(b + 0x32)); seen[n] = 1
        elif f % 200 == 0: print(f, '枠', n, d, '段 %08X' % L(b), '速さ', vx)
        pv[n] = d
print('中心からの差の最大（横, 縦, 横の最大の近くにいた f）', big)
