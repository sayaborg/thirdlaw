# レイノス：敵の歩く機体（$4E52＝地上・$4E46＝宙、種類 1）が、拍子の f（＋$1A & $F0CE ＝ 0）に地上にいた時、自機との縦の差（12 px 以上か）と、跳んだ・撃ったを数える（検証 368 章）
# 使い方：python3 romtools/scratch/verify/lybeat.py 状態 f [向き]
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); K = sys.argv[3:]; e = emu(); e.load(open(D + S + '.bin', 'rb').read()); C = collections.Counter(); A = {}
for f in range(F):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(K if f % 200 < 60 else []); m = mem(e); py = s32(m, 0xB038)
    for a in range(0xB05C, 0xB710, 0x2C):
        h = w16(m, a); q = A.get(a)
        if q and h in (0x4E46, 0x4E52) and int(m[a + 0x15]) == 1:   # 前の f に拍子だった物が、次の f に宙の処理へ移ったか
            C['差 %s → %s' % ('12以上' if q[1] >= 12 else '12未満', '跳んだ' if s32(m, a + 0x22) < -1 else '跳ばない')] += 1
        A.pop(a, None); t = w16(m, a + 0x1A)
        if h == 0x4E46 and int(m[a + 0x15]) == 1 and t and ((t + 1) & int(m[0xF0CE])) == 0: C['宙'] += 1
        if h == 0x4E52 and int(m[a + 0x15]) == 1 and t and ((t + 1) & int(m[0xF0CE])) == 0: A[a] = (f, abs(s32(m, a + 8) - py))
print(S, dict(C))
