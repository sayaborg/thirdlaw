# ヴァルケン：自機に跳びながら進ませ、指定した処理の物が地形に入った・床に乗った f と、その時の速さを見る（検証 388 章）。
#  地形の見方は vterrin.py と同じ（$7F2B92・$7F1312 → 属性 $7F1112 のビット 7）。自機の耐久は保つ。弾は撃たない。
#  使い方：python3 … 状態 処理（＋0。16 進） f 数 押すキー 跳ぶ f 数／90（0 は跳ばない）
#  種類は処理の番地（＋0）で見分ける。組（＋2A）は、枠を使い回した別の物に前の値が残るので使わない（検証 388.1）
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
st, G, N, K, J = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), [k for k in sys.argv[4].split('+') if k != '-'], int(sys.argv[5])
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); T = collections.defaultdict(list); n0 = None
for f in range(N):
    e.data.memory.assign(0x7E0000 + 0x14D5, '|u1', 1); e.step(K + (['B'] if f % 90 < J else [])); m = bytes(e.ram()[0x7E0000])
    W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; cx, cy, w = S(0x1C0), S(0x1C2), (W(0x1A40) & 255) * 16
    def solid(X, Y):
        if not (0 <= X < w * 16 and Y >= 0): return 0
        i = (Y >> 4) * w + (X >> 4); t = m[0x12B92 + i] | (m[0x11312 + (i >> 3)] >> (7 - (i & 7)) & 1) << 8; return m[0x11112 + t] >> 7 if t < 512 else 0
    n0 = n0 or W(0x19D0)
    if W(0x19D0) != n0: print('場面が移った f', f); break
    for s in range(0x0600, 0x1A00, 2):
        if W(s + 2) not in (0x8283, 0x8483) or W(s) != G: continue
        x, y, h = S(s + 0x22), S(s + 0x26), W(s + 0x10)
        if h > 128 or not (0 <= x < 256 and 0 <= y < 224): continue
        T[s].append((f, x + cx, y + cy, solid(x + cx, y + cy - h), solid(x + cx, y + cy), solid(x + cx, y + cy + h), solid(x + cx, y + cy + h + 1), S(s + 0x1E) + m[s + 0x1D] / 256, cx, cy, h))
for s, r in T.items():
    print('枠 %X 半高 %d 画面の中 %d f（f %d〜%d）地図の横 %d〜%d 縦 %d〜%d' % (s, r[0][10], len(r), r[0][0], r[-1][0], min(q[1] for q in r), max(q[1] for q in r), min(q[2] for q in r), max(q[2] for q in r)),
          '中：上 %d 中心 %d 下 %d・床の 1 px 上 %d' % (*(sum(q[i] for q in r) for i in (3, 4, 5)), sum(q[6] and not q[5] for q in r)))
    p = None
    for q in r:
        k = (q[3:6], q[6]);
        if k != p and (any(q[3:7]) or p): print('   f%d 地図 %d,%d 上%d 中%d 下%d 下の先%d 縦の速さ %.2f カメラ %d,%d' % (*q[:7], q[7], q[8], q[9]))
        p = k if any(q[3:7]) else None
