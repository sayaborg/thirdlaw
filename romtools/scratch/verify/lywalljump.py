# レイノス：共通の地上の処理（$CF5E）が $CF98 で「横の壁に止められた」($B714≠0) から跳んだ回数と、その時の操縦の種類・数え（検証 368 章）
# 使い方：python3 romtools/scratch/verify/lywalljump.py 状態 f [向き]。壁の判定は $B714 を物ごとに見られないので、「地上の処理から、操縦の跳ぶ印の無い f に跳んだ」を数える
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); K = sys.argv[3:]; e = emu(); e.load(open(D + S + '.bin', 'rb').read()); P = {}; C = collections.Counter(); L = []
for f in range(F):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(K if f % 200 < 60 else []); m = mem(e); cx, cy = w16(m, 0x8058), w16(m, 0x805C)
    for a in range(0xB05C, 0xB710, 0x2C):
        h, k, t, vy = w16(m, a), int(m[a + 0x15]), w16(m, a + 0x1A), s32(m, a + 0x22); x, y, vx = s32(m, a + 0xC), s32(m, a + 8), s32(m, a + 0x1E); q = P.get(a)
        P[a] = (h, x, y, vx, t, vy)
        if not q or t != q[4] + 1 or not (vy < -1.5 and abs(q[5]) < 0.01) or not 1 <= k <= 10: continue
        beat = (t & int(m[0xF0CE])) == 0
        C['%X→%X 種類%d %s' % (q[0], h, k, '拍子' if beat else '拍子でない')] += 1
        if not beat: L.append('f%d %X→%X 種類%d 数え%d 横%.1f→%.1f(速さ%.2f) 縦%.1f vy%.3f' % (f, q[0], h, k, t, q[1] + cx, x + cx, q[3], y + cy, vy))
print(S, dict(C)); [print('  ', l) for l in L[:9]]
