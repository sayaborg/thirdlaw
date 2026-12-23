"""検証 537：レイノス 5 面目の終わりに来る強い機体（地上 $4F56、空中 $4FCE）が、いつ跳び、空中で噴くか（実）。自機の高さを相手の高さ＋DY に置き続ける。
 python3 lyacejump.py 状態 f数 DY[,DY…]（px。＋が下）"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
P = lambda e, a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); sg = lambda v: v - 65536 if v > 32767 else v
for DY in map(int, sys.argv[3].split(',')):
    e = emu(); e.load(open(D + sys.argv[1], 'rb').read()); e.run(1); P(e, 0x8086, 1); st = None; J = []; L = []; Y = []; G = []; up = 0; S = []
    for f in range(int(sys.argv[2])):
        P(e, 0xB044, 0x1000); m = mem(e)
        for a in range(0xB3A0, 0xB558, 0x2C):
            h = int(w16(m, a))
            if h not in (0x4F56, 0x4FCE): continue
            y = sg(int(w16(m, a + 8))); v = sg(int(w16(m, a + 0x22))) + int(w16(m, a + 0x24)) / 65536; P(e, 0xB038, y + (DY if len(L) > 1 or L and f - L[0] > 100 else 0)); S.append((f, y, round(v, 2), '%X' % h)); P(e, 0xB03C, 60)
            e.data.memory.assign(0xFF0000 + a + 0x14, '|u1', 24)
            if h != st: (J if h == 0x4FCE else L).append(f); st = h
            if h == 0x4FCE: Y.append(v)
            G.append(y); break
        e.step([['A'], ['B'], ['C'], ['START']][f // 8 % 4] if w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000 and f % 8 < 4 else [])   # 会話の文を送る
    air = [min(q for q in L if q > j) - j for j in J if any(q > j for q in L)]; gnd = [min(q for q in J if q > l) - l for l in L if any(q > l for q in J)]
    print('自機の高さ', DY, '跳んだ数', len(J), '空中の長さ', air[:8], '地上の長さ', gnd[:8], '縦の速さ', (round(min(Y), 2), round(max(Y), 2)) if Y else '', '相手の画面の縦', (min(G), max(G)) if G else '出ない')
    i = next((k for k, q in enumerate(S) if L and q[0] >= L[0] + 95), 0); print('   ', *['f%d 縦%d 速%s %s' % (q[0] - S[i][0], q[1], q[2], q[3]) for q in S[i:i + 400:16]], sep=' | ')
