"""レイノス2：地形のますの形の表（主記憶 $002D1000。1 形 256 バイト ＝ 16×16 px、0 は空き）を、列ごとの上の端と下の端にして取り出す（解析 13・検証 316 章）。
  python3 romtools/leynos2_shapes.py [状態の名前]   →  assets/original/romdata/leynos2/tile_shapes.json（原作のデータ）
形の番号は 0〜31。0x20（左右の裏返し）と 0x40（上下の裏返し）は番号の外の印なので、ここでは裏返す前の形だけを出す。
出す値：形ごとに、つまった列は [上の端, 下の端 ＋ 1]（ますの上の辺から下へ px）、空の列は null。すき間のある列は無い（あれば止まる）"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import leynos2_weapon_fire as W
W.load(sys.argv[1] if len(sys.argv) > 1 else 'l2_begin_m1.st'); out = []
for k in range(32):
    t = [W.e.peekL8(0x002D1000 + 256 * k + i) for i in range(256)]; cols = []
    for x in range(16):
        c = [y for y in range(16) if t[16 * y + x]]; assert not c or len(c) == c[-1] - c[0] + 1
        cols.append([c[0], c[-1] + 1] if c else None)
    out.append(cols)
json.dump(out, open(os.path.join(HERE, '..', 'assets', 'original', 'romdata', 'leynos2', 'tile_shapes.json'), 'w'), separators=(',', ':'))
print(sum(any(c) for c in out), '個の形')
