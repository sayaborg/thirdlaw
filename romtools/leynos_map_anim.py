# レイノス（MD）：地図の書きかえ（$9A6、表 $88E）のうち、絵だけが変わる物（当たりは変わらない）の絵を作る。解析 34。
#   6a の番人（陸上の艦、処理 $6702〜）：表 3／4 番を 2 フレームごとに交互（$6776：時計の 2 の位で 3＋0／3＋1）。3 番は元の地図と同じ、4 番は列 187〜189 の絵。
#     倒れたあと（$678C〜）：8 フレームごとに 13 番 → 12 番（列 190、191）と書きかえ、そのたびに爆発を出す。
#   7b の大きい艦（処理 $6A18、噴射 $6B30〜）：表 10／11 番。10 番は元の地図と同じ、11 番は列 16〜34 の噴射の絵。噴射が出ている間だけ 11 番。
# 使い方：python3 leynos_map_anim.py [出力のフォルダ]（既定 /tmp/lymap）。出すもの：<場面>_<番号>.png と pos.json（絵の左上の地図上の位置）
# 原作の絵なので、リポジトリに入れるときは assets/original/bg/ にだけ置く（leynos_map_open.py の絵と同じ扱い）
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leynos_map_open as O
from emu import Emu
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/lymap'; os.makedirs(out, exist_ok=True)
S = os.path.join(root, 'assets/original/romdata/states/leynos/'); e = Emu('l'); pos = {}
for nm, ent, st in (('6a', 4, 'st_auto6_EADA.bin'), ('6a', 12, 'st_auto6_EADA.bin'), ('6a', 13, 'st_auto6_EADA.bin'), ('7b', 11, 'st_scene7b.bin')):
    at, blk = O.new_cols(nm, ent); key = '%s_%d' % (nm, ent)
    pos[key] = O.draw_patch(nm, blk, open(S + st, 'rb').read(), e, os.path.join(out, key + '.png'))
    print(key, '当たりの変わるます', len(at), '絵の変わるます', len(blk), '絵の左上', pos[key])
json.dump(pos, open(os.path.join(out, 'pos.json'), 'w'))
