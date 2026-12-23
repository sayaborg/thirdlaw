# レイノス2 任務 2：中心を上へ少しずつ動かし、鍵が順に並んでいない組（912 の次が 672）がどちらの向きで使われるかを見る（検証 387 章）。
# 使い方：python3 … 状態 始めの縦 終わりの縦 1f の px [折り返しの縦]。限界と自機の位置を書きかえて運ぶ（romtools/leynos2_m2_top.py と同じやり方）
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
import leynos2_place as P
st, y0, y1, v = sys.argv[1], *map(float, sys.argv[2:5]); back = float(sys.argv[5]) if len(sys.argv) > 5 else None
A = 0x06018960; e = Sat(); e.run(2); e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(1)
def W(a, x, n):
    for i in range(n): e.poke8(a + i, (int(x) >> (8 * (n - 1 - i))) & 255)
def look():
    b = bytearray(e.ram()); b[0::2], b[1::2] = b[1::2], b[0::2]; z = P.read(bytes(b))
    return [round(c / 16 - 1024) for c in z['cam']], {round(g['key'] / 16 - 1024): [r[0] for r in g['recs']] for g in z['groups'] if 400 < g['key'] / 16 - 1024 < 1300}
c, g = look(); print('始め', c, g); y, d, f, prev = y0, -1, 0, g
while f < 3000:
    W(0x060202E0 + 4, (4320 + 1024) * 16, 4); W(0x060202E0 + 8, 1024 * 16, 4)
    W(A + 0x9C, 2700 * 16, 4); W(A + 0xA2, y * 16, 2); W(0x060189A8, 700, 2); e.step([]); f += 1
    c, g = look()
    for k in g:
        if g[k] != prev.get(k): print('f%d 中心の縦 %d 組 %d %s → %s' % (f, c[1], k, prev.get(k), g[k]))
    prev = g; y += d * v
    if d < 0 and y < y1:
        if back is None: break
        d = 1; print('折り返し f%d 中心 %d' % (f, c[1]))
    if d > 0 and y > back: break
print('終わり f%d' % f, c, g)
