# レイノス2：敵と味方の機体の跳びの高さ px・長さ f・離れた時の速さを実機で集める（検証 431 章）
#  使い方：python3 romtools/scratch/verify/l2foehop.py f数 状態 [状態 …]   自機は 90 f ごとに左右へ歩き、30 f ごとに会話を送る（A）
#  高さは上向きの速さ（r11＋10、1/16 px/f）の和。速さが変わり始めるまで（構え）は数えない。跳び：縦の速さが −1 px/f より速い上向きになった f から、縦の速さが 0 で 2 f 続くまで
import os, sys, collections; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W
e = W.e; N = int(sys.argv[1]); R = collections.defaultdict(list); s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
for S in sys.argv[2:]:
    W.load(S + '.st'); J = {}; P = {}
    for f in range(N):
        for i, v in enumerate((700 >> 8, 700 & 255)): e.poke8(0x060189A8 + i, v)
        e.step([('LEFT' if f // 90 % 2 else 'RIGHT')] + (['A'] if f % 30 < 2 else []))
        for n in list(range(8, 20)) + list(range(81, 113)):
            b = 0x06018824 + 120 * n; h = L(b + 4)
            if not 0x060A0000 <= h < 0x060B8000: J.pop(n, None); P.pop(n, None); continue
            vy = s(e.peek16(b + 18)) / 16; q = P.get(n); P[n] = (h, vy); j = J.get(n)
            if j is None and q and q[0] == h and vy < -1 and q[1] > -0.5: J[n] = [f, vy, -vy, 0, L(b) & 0xFFFFF]
            elif j:
                if j[2] == -j[1] and vy == j[1]: j[0] = f; continue   # 構えの間は速さだけ入って体は動かない（$06032C94。検証 226.1）
                j[2] += max(0, -vy); j[3] = j[3] + 1 if vy == 0 else 0
            if j and j[3] >= 2: R[(n < 81, '%05X' % (h & 0xFFFFF), S.split('_m')[-1][0])].append((j[1], round(j[2]), f - j[0] - 1, '%05X' % j[4])); del J[n]
for (al, h, m), v in sorted(R.items(), key=str): print('任務', m, '味方の枠' if al else '敵の枠', '処理', h, '回', len(v), '［離れた速さ, 高さ, 長さ, 段］', sorted(v)[:40:max(1, len(v) // 14)])
