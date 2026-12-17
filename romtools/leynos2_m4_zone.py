"""レイノス2：任務 4 の終わりで読みこむ区域（置き場の表と地形の地図）を取り出し、place_zones.json の "4" に入れる（検証 70 章）。
  python3 romtools/leynos2_m4_zone.py <place_zones.json>
l2_m4_escort.st（中心 13379）から右へ進み、敵の枠 81〜112 の動きの番地（+4）を毎 f 0 にして「敵がいない」を起こす。
段階 $06037CE4 は、物 17（大きい車）が生きていて中心が $3F000（15104 px）以上で敵が 0 になると、会話 4、表を止め、読みこみを頼む（$0602F960＝$0606、$0602F9CA＝4）。
頼みの手順（c＝4）は置き場の表を読む処理 $0602FAE0 を持たないが、ディスクの読みこみが区域の頭 $002DC000 からの表と地形の地図を入れかえる（実）。
会話が終わると段階 $06037D54 が左の限界を 14592 へ寄せる物を置き、$0602F9D4 を自分で呼ぶ（表を読みこみ、止めを解く）。
止めの印 $0602F9CE が 0 になる前の拍の主記憶から表を、頼みの手順が終わった拍から地図を、leynos2_place.zone で読む。ほかの任務の欄は残す。"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import leynos2_weapon_fire as W
from leynos2_place import zone
e = W.e
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def mem(): m = bytearray(e.ram()); m[0::2], m[1::2] = m[1::2], m[0::2]; return bytes(m)
W.load('l2_m4_escort.st'); e.run(1); W.setslot(2, 27)
m = None
for f in range(3000):
    for n in range(81, 113): W16(0x06018824 + 120 * n + 4, 0); W16(0x06018824 + 120 * n + 6, 0)
    W16(0x060189A8, 700)
    st = e.peek8(0x0602F9CE)
    if st == 1: m = mem()   # 止めている間は毎 f 写す。止めが解けた f に、その前の拍の写しが残る
    if st == 0 and m is not None: break
    e.step(['RIGHT'] + (['B'] if f % 2 == 0 else []) + (['C'] if e.peek8(0x06018A58) and f % 20 == 0 else []))
assert m is not None and e.peek8(0x0602F9CE) == 0, '区域を読みこまなかった'
z = zone(m, mem())   # 地図は止めが解けた拍から（頼みの手順はその前に終わっている）
out = sys.argv[1]
d = json.load(open(out)) if os.path.exists(out) else {}
d['4'] = [z]
json.dump(d, open(out, 'w'), ensure_ascii=False)
print('表を読みこんだ f', f, '軸', z['kax'], 'k0', z['k0'], '地図', z['col']['w'], z['col']['h'])
for g in z['groups']: print(g['key'] // 16 - 1024, [r[:5] + [r[5] // 16 - 1024, r[6] // 16 - 1024] for r in g['recs']])
