# 敵・味方の機体の跳びの、横の進み px と離れた時の横の速さを、実機で物ごとに集める（検証 642 章。元は foehop.py。高さと長さはそちら）
#  使い方：python3 romtools/scratch/verify/hopfar.py v|l f数 状態 [状態 …]   自機は 97 f ごとに 40 f 跳ぶを押す。1 回の跳び：縦の速さが 0 に近い所から −1.5 px/f より速く上がり、また 0 に近い値で止まるまで
import os, sys, struct, collections; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', '..'), H]
G, N, ST = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; R = collections.defaultdict(list); SD = os.path.join(H, '..', '..', '..', 'assets', 'original', 'romdata', 'states')
if G == 'v':
    from emu import Emu; e = Emu('v')
else:
    from leynos_watch import emu, mem, w16, s32, D; e = emu()
def rows():
    if G == 'v':
        r = e.ram()[0x7E0000]; u = lambda a: struct.unpack_from('<H', r, a)[0]
        for a in range(0x1578, 0x17BC, 0x3A):
            if u(a): yield a, '組 %04X' % u(a + 0x2A), struct.unpack_from('<h', r, a + 0x26)[0], struct.unpack_from('<i', r, a + 0x1C)[0] / 65536, 0, struct.unpack_from('<i', r, a + 0x18)[0] / 65536
    else:
        m = mem(e); cy = w16(m, 0x805C)
        for a in range(0xB05C, 0xB710, 0x2C):
            if w16(m, a): yield a, '種類 %d' % int(m[a + 0x15]), s32(m, a + 8) + cy, s32(m, a + 0x22), w16(m, a), s32(m, a + 0x1E)
for S in ST:
    e.load(open(os.path.join(SD, S + '.bin') if G == 'v' else D + S + '.bin', 'rb').read()); P = {}; J = {}
    for f in range(N):
        if G == 'v': e.data.memory.assign(0x7E14D4, '<u2', 256)
        else: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
        e.step((['B'] if f % 97 < 40 else []) + (['A'] if G == 'v' and f % 40 < 3 else [])); cam = struct.unpack_from('<h', e.ram()[0x7E0000], 0x199A)[0] if G == 'v' else 0; live = set()
        for a, k, y, vy, h, vx in rows():
            live.add(a); q = P.get(a); P[a] = (k, y, vy)
            if q is None or q[0] != k: J.pop(a, None); continue
            j = J.get(a)
            if j is None and vy < -1.5 and q[2] > -0.6: J[a] = [f, q[1], y, vy, -vy, h, vx, vx]   # 離れた
            elif j is not None:
                j[7] += vx; j[4] += max(0, -vy)   # 高さは上向きの速さの和（画面の送りに左右されない）
                if abs(vy) < 0.05 and q[2] > 1: R[(k, '%X' % j[5] if G == 'l' else '')].append((round(j[4]), f - j[0], round(j[6], 2), S, round(j[7]))); del J[a]
        for a in list(P):
            if a not in live: P.pop(a); J.pop(a, None)
med = lambda a: sorted(a)[len(a) // 2]
for k, v in sorted(R.items()): print(k[0], k[1], '回', len(v), '高さ 中央', med([q[0] for q in v]), '長さ f 中央', med([q[1] for q in v]), '｜進みの大きさ 中央', med([abs(q[4]) for q in v]), '範囲', min(abs(q[4]) for q in v), '〜', max(abs(q[4]) for q in v), '｜離れた時の横の速さ', sorted({abs(q[2]) for q in v})[:12], '状態', sorted({q[3] for q in v}))
