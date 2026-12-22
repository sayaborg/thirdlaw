# レイノス2：地形のますの形の表（$002D1000。1 形 256 バイト＝16×16 px。0＝空き、ほかは面の角度＋1）を読む（検証 316 章）。
# 使い方：python3 romtools/scratch/verify/l2tile.py <状態ファイル> [--dump]   形ごとに、列ごとの上の端と下の端（px）と、面の角度の値を出す
import sys, collections
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e; W.load(sys.argv[1])
for s in range(32):
    t = [e.peekL8(0x002D1000 + 256 * s + i) for i in range(256)]
    col = [[y for y in range(16) if t[16 * y + x]] for x in range(16)]
    top = ''.join('%3s' % (c[0] if c else '.') for c in col); bot = ''.join('%3s' % (c[-1] if c else '.') for c in col)
    full = all(len(c) == (c[-1] - c[0] + 1) for c in col if c)
    print('%02X 上%s | 下%s | 角度 %s%s' % (s, top, bot, dict(collections.Counter(v for v in t if v).most_common(4)), '' if full else ' すき間あり'))
