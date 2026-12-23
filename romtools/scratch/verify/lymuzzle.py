# レイノス：敵の弾の枠（$AE78〜）に弾が入った f に、処理・傷 ＋13・速さ ＋1E／＋22・いちばん近い敵からの位置を並べる（検証 440 章）
# 使い方：python3 romtools/scratch/verify/lymuzzle.py 状態 f数。x・y は敵の位置から（右が＋、下が＋）。向きは敵の ＋7 のビット 0（1 右）
import collections, os, struct, sys
sys.path.insert(0, 'romtools')
from emu import Emu
D = 'assets/original/romdata/states/leynos/'; N = int(sys.argv[2]); e = Emu('l'); e.load(open(D + sys.argv[1] + '.bin', 'rb').read())
C = collections.defaultdict(collections.Counter); old = [0] * 10
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    k = ['RIGHT'] if f % 480 < 300 else ['LEFT'] if f % 480 < 420 else []
    if f % 90 < 25: k = k + ['B']
    if f % 40 == 39: k = k + ['A']
    e.step(k); b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]
    W = lambda a: struct.unpack_from('>H', b, a)[0]; L = lambda a: struct.unpack_from('>i', b, a)[0] / 65536
    s = [W(0xAE78 + 0x2C * i) for i in range(10)]
    for i, (a, c) in enumerate(zip(old, s)):
        if not c or a: continue
        q = 0xAE78 + 0x2C * i; y, x, vx, vy = L(q + 8), L(q + 0xC), L(q + 0x1E), L(q + 0x22)
        z = [(abs(x - L(o + 0xC)) + abs(y - L(o + 8)), o) for o in range(0xB3A0, 0xB558, 0x2C) if W(o)]
        if not z or min(z)[0] > 120: C['?%04X 傷 %d' % (c, b[q + 0x13])]['(%d,%d) v(%.2f,%.2f)' % (x, y, vx, vy)] += 1; continue
        o = min(z)[1]; r = 1 if b[o + 7] & 1 else -1
        C['敵 %04X 弾 %04X 傷 %d 速さ %.2f' % (W(o), c, b[q + 0x13], (vx * vx + vy * vy) ** .5)]['%s(%d,%d) v(%.1f,%.1f)' % ('右' if r > 0 else '左', round(x - L(o + 0xC)), round(y - L(o + 8)), vx, vy)] += 1
    old = s
print(sys.argv[1]); [print('  ', sum(v.values()), k, '｜', ' '.join('%s×%d' % t for t in v.most_common(5))) for k, v in sorted(C.items())]
