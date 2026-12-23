# 〔訂正 検証 388.2〕組（＋2A）は、枠を使い回した別の物に前の値が残るので、別の物まで数える。処理の番地で見分ける vterrtouch.py を使うこと
# ヴァルケン：指定した組（＋2A）の物が、実機で地形のますの中にいる f を数える（検証 386 章）。点は原作の $82:A2E6 と同じ：中心と、上下に ＋10（体の半分の高さ）。
#  ますは $7F2B92・$7F1312 → 属性 $7F1112 のビット 7（床・壁）。自機の耐久は保つ。使い方：python3 … f 数 押すキー（- は無し） 組,組（16 進） 状態…
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); N = int(sys.argv[1]); K = [k for k in sys.argv[2].split('+') if k != '-']; G = {int(x, 16) for x in sys.argv[3].split(',')}
for st in sys.argv[4:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); T = collections.defaultdict(lambda: [set(), 0, 0, 0, 0, 0]); py = {}
    for f in range(N):
        e.data.memory.assign(0x7E0000 + 0x14D5, '|u1', 1); e.step(K); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; cx, cy, w = S(0x1C0), S(0x1C2), (W(0x1A40) & 255) * 16
        def solid(X, Y):
            if not (0 <= X < w * 16 and Y >= 0): return 0
            i = (Y >> 4) * w + (X >> 4); t = m[0x12B92 + i] | (m[0x11312 + (i >> 3)] >> (7 - (i & 7)) & 1) << 8; return m[0x11112 + t] >> 7 if t < 512 else 0
        for s in range(0x0600, 0x1A00, 2):
            if W(s + 2) not in (0x8283, 0x8483) or not W(s) or W(s + 0x2A) not in G or s == 0x14CA: continue
            x, y, h = S(s + 0x22), S(s + 0x26), W(s + 0x10)
            if not (0 <= x < 256 and 0 <= y < 224) or h > 128: continue
            q = T['%04X' % W(s + 0x2A)]; q[0].add(s); q[1] += 1; q[2] += solid(x + cx, y + cy - h); q[3] += solid(x + cx, y + cy); q[4] += solid(x + cx, y + cy + h); q[5] += solid(x + cx, y + cy + h + 1)
    print(st, {k: '枠 %d・画面の中 %d f・地形の中 上 %d 中心 %d 下 %d・下の 1 px 先 %d' % (len(v[0]), *v[1:]) for k, v in T.items()})
