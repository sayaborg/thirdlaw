"""ヴァルケンの、壊れると地図のますが書きかわる物の行を作る（試作 443）。元は romdata/scenes/breaks.json（romtools/valken_breaks.py。検証 371.1・407 章）。
rows(場面, 当たりの地図 A, 種類, x, y, 副番号, ずらす横 dx) → [[ますの左, ますの上, 絵の番号, 当たり], …]（書きかわる順。FLD.breakMap に渡す）
  絵の番号：書きかえ後の絵 v<場面 2 桁>brk の何番目か（-1 は空き）。当たり：書きかえ後の四角の並び（空なら抜けるだけ）。当たりが元と変わらないますは 0（地形に触らない）
key：'edge' は、同時に走るもう 1 つの書きかえ（つながっていた壁の縁。検証 573.3）
x・y は配置表の座標、A は場面の地図（横に dx px ずらしてある時だけ dx を渡す。試作の px ＝ 原作の px ＋ dx）"""
import json, os
import tiles
BRK = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'original', 'romdata', 'scenes', 'breaks.json')))
T = tiles.T
def shift(r, x, y): return [r[0] + x, r[1] + y, r[2] + x, r[3] + y, r[4], *[v + y for v in r[5:]]]
def rows(scene, A, kind, x, y, sub, dx=0, key='rows'):
    q = BRK[str(scene)]; B = A.copy(); out = []; L = [(n, (y + b) // T, (x + dx + a) // T) for n, a, b in q[key].get('%02X:%d' % (kind, sub), [])]
    L = [t for t in L if 0 <= t[1] < A.shape[0] and 0 <= t[2] < A.shape[1]]
    for n, r, c in L: B[r, c] = q['attr'][str(n)]
    new = tiles.valken_map(B)
    for n, r, c in L:
        same = B[r, c] == A[r, c] or not (tiles.valken(int(B[r, c]))[0] or tiles.valken(int(A[r, c]))[0])
        out.append([c * T, r * T, q['pics'].index(n) if n else -1, 0 if same else [shift(s, c * T, r * T) for s in tiles.rects(1, 1, lambda i, j: new(c + i, r + j))]])
    return out
def objs_rows(scene, A, objs, kinds, dx=0):
    """配置表 objs（[種類, x, y, 副番号]）の何番目か → 行"""
    return {i: rows(scene, A, o[0], o[1], o[2], o[3], dx) for i, o in enumerate(objs) if o[0] in kinds}
