"""レイノス2：任務 5 の 2 つ目の区域の置き場の表を取り出し、place_zones.json の "5" に入れる（検証 66 章）。
  python3 romtools/leynos2_m5_zone.py <place_zones.json>
l2_play_m5c_3000.st（段階 $060379C4、中心 10080）から、左を押し続けて撃つ（leynos2_clear.py と同じ撃ち方）。
中心が 9440 px 未満になると段階が会話 5 を出し、区域の読みこみを頼む（$0602F960＝$150E、$0602F9CA＝7）。
区域の頭 $002DC000 の 4 バイトが変わったあと（実：会話 5 の 105 f 後）、置き場の表の読みこみ $0602F9D4 が止めの印 $0602F9CE を 0 にする前の拍の主記憶（組を処理する前。記録の種類が −4 に書きかわっていない）を leynos2_place.zone で読む（置き場の表・軸 kax・たどり始めの鍵 k0・地形の地図 col。検証 69 章）。
ほかの任務の欄（"2" など）はそのまま残す。主記憶の写しの形は leynos2_place.py と同じ。"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import leynos2_weapon_fire as W
from leynos2_place import zone
e = W.e; AX = 0x0602F9CD
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def head(): return (e.peekL16(0x2DC000) << 16) | e.peekL16(0x2DC002)
W.load('l2_play_m5c_3000.st'); e.run(1); W.setslot(2, 27)
h0 = head()
for f in range(2000):
    W16(0x060189A8, 700)
    e.step(['LEFT'] + (['B'] if f % 2 == 0 else []))
    if head() != h0: break
assert head() != h0, '区域が入れかわらなかった'
f1 = f
def mem(): m = bytearray(e.ram()); m[0::2], m[1::2] = m[1::2], m[0::2]; return bytes(m)
m = mem()
for f in range(600):
    if e.peek8(0x0602F9CE) == 0: break
    m = mem(); W16(0x060189A8, 700); e.step(['LEFT'])
assert e.peek8(0x0602F9CE) == 0, '置き場の表の読みこみが終わらなかった'
for _ in range(600):
    if e.peek8(0x0602F9CB) == 0: break
    W16(0x060189A8, 700); e.step([])
assert e.peek8(0x0602F9CB) == 0, '読みこみの頼みの手順が終わらなかった'
z = zone(m, mem())   # m：止めの印が 0 になる（$0602F9D4 が呼ばれる）前の拍（組はまだ処理されていない）。地形の地図は、頼みの手順が終わった拍から
out = sys.argv[1]
d = json.load(open(out)) if os.path.exists(out) else {}
d['5'] = [z]
json.dump(d, open(out, 'w'), ensure_ascii=False)
print('区域が入れかわった f', f1, '表を読みこんだ f', f1 + f, '軸', z['kax'], 'k0', z['k0'], '地図', z['col']['w'], z['col']['h'])
for g in z['groups']: print(g['key'] // 16 - 1024, [r[:5] + [r[5] // 16 - 1024, r[6] // 16 - 1024] for r in g['recs']])
