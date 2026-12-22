"""レイノス2：地形の地図の「基点」を取り出す（検証 318.1。プ＋実）。
  python3 romtools/leynos2_mapbase.py  →  assets/original/romdata/leynos2/map_base.json（原作のデータ）
原作は地図を引く前に、面ごとの基点（かたまり＝512 px の数。$0602F9A0〜に 1〜3 枚目の横・縦）を引く（$06030B1C〜$06030B34）。
 **地図の座標 ＝（自機の座標 ＋ 1024 − 基点 × 512）を、地図の大きさで割った余り**。絵も当たりもこの 1 つの式で引く（tools/tiles.py の leynos2_at）。
出力：任務 → 区域の並び（0 は任務の始め、1〜は任務の途中で読みこむ区域。place_zones.json の並びと同じ）→ {pic: 絵（2 枚目）の [横, 縦], col: 当たり（3 枚目）の [横, 縦]}。単位は px"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import leynos2_weapon_fire as W
OUT = os.path.join(HERE, '..', 'assets', 'original', 'romdata', 'leynos2')
# 区域ごとの状態ファイル。任務 4 の区域は、始めと同じ地形を読み直す（取り出した地図の中身が同じ）
ST = {'1': ['l2_begin_m1'], '2': ['l2_begin_m2', 'l2_m2_base'], '3': ['l2_begin_m3'], '4': ['l2_begin_m4', 'l2_m4_r4c'], '5': ['l2_begin_m5', 'l2_boss_m5_go'], '6': ['l2_begin_m6'], '7': ['l2_begin_m7']}
C, Z = (json.load(open(os.path.join(OUT, f))) for f in ('col.json', 'place_zones.json')); res = {}
for m, sts in ST.items():
    cols = [C[m]] + [z['col'] for z in Z.get(m, [])]; assert len(cols) == len(sts); res[m] = []
    for st, c in zip(sts, cols):
        W.load(st + '.st'); W.e.run(2); g = lambda a, k: [W.e.peek16(a + 4 * k), W.e.peek16(a + 4 * k + 2)]
        assert [32 * v for v in g(0x0602F9AC, 2)] == [c['w'], c['h']], (m, st)   # 状態の地図の大きさが、取り出した当たりの地図と同じ（その区域の状態であること）
        res[m].append({'pic': [512 * v for v in g(0x0602F9A0, 1)], 'col': [512 * v for v in g(0x0602F9A0, 2)]})
json.dump(res, open(os.path.join(OUT, 'map_base.json'), 'w'), separators=(',', ':')); print(res)
