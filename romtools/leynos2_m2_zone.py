"""レイノス2：任務 2 の基地の中の区域の置き場の表を取り出す（検証 53・56 章）。
  python3 romtools/leynos2_m2_zone.py <出力の json>
l2_run_m2_1500.st（assets/original/romdata/states/leynos2/rest_20261212/ のものを /home/claude/rom/saturn_save/ へ展開）から、
leynos2_m2_base.py と同じ手順（門を壊し、自機を右へ運ぶ）で進め、区域を読みこむ前の拍（組をたどる軸 $0602F9CD が 1 → 0 になる直前。組を処理する前なので記録の種類が −4 に書きかわっていない。検証 69 章）の
主記憶を leynos2_place.read で読む。主記憶の写しの形は leynos2_place.py と同じ（低位 1 MB ＋ 上位 1 MB、2 バイトずつ入れかえ済み）。
出力：{"2": [区域 1 つ分の leynos2_place.zone の結果（置き場の表・軸 kax・たどり始めの鍵 k0・地形の地図 col。検証 69 章）]}。ほかの任務の欄は残す。make_valken_scenes.py が任務の欄 l2.zones にする。"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
from leynos2_place import zone
SAVE = '/home/claude/rom/saturn_save/'; P = 0x06018960; OT = 0x06018824; AX = 0x0602F9CD
e = Sat(); e.run(2); e.load(open(SAVE + 'l2_run_m2_1500.st', 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
def mem(): m = bytearray(e.ram()); m[0::2], m[1::2] = m[1::2], m[0::2]; return bytes(m)
r1 = 0x0601ADF8
W32(r1 + 32, 0); W32(r1 + 44 + 32, 0); W16(r1 + 44 + 24, 0x4000 + 100 * 16); W16(r1 + 44 + 26, 0x4000 - 40 * 16); W16(r1 + 16, 1); W32(r1 + 40, 0x060A4190)
e.step([])
gate = [n for n in range(81, 113) if 0x060A4190 <= L(OT + 120 * n + 4) < 0x060A4700]
for f in range(30): e.step([])
for n in gate: W16(OT + 120 * n + 0x1C, 0)
for f in range(600): W16(0x060189A8, 700); e.step([])
done = False
for X, Y, N in ((2700, 300, 200), (3300, 300, 200), (3900, 300, 200), (4300, 300, 600), (4300, 300, 400), (4320, 400, 800)):
    for f in range(N):
        if f < 3: W32(P + 0x9C, X * 16); W16(P + 0xA2, Y * 16)
        m = mem(); W16(0x060189A8, 700); e.step(['A'] if f % 20 < 2 else ['B'] if 10 <= f % 20 < 12 else [])
        if e.peek8(AX) == 0: done = True; break
    if done: break
assert done, '区域が入れかわらなかった'
for _ in range(600):
    if e.peek8(0x0602F9CB) == 0: break
    W16(0x060189A8, 700); e.step([])
assert e.peek8(0x0602F9CB) == 0, '読みこみの頼みの手順が終わらなかった'
z = zone(m, mem())   # m：軸が 0 になる（$0602F9D4 が呼ばれる）前の拍（組はまだ処理されていない）。地形の地図は、頼みの手順が終わった拍から
out = sys.argv[1]; d = json.load(open(out)) if os.path.exists(out) else {}
d['2'] = [z]   # ほかの任務の欄（"5" など）はそのまま残す
json.dump(d, open(out, 'w'), ensure_ascii=False)
print('軸', z['kax'], 'k0', z['k0'], '地図', z['col']['w'], z['col']['h'])
for g in z['groups']: print(g['key'] // 16 - 1024, [r[:3] + [r[5] // 16 - 1024, r[6] // 16 - 1024] for r in g['recs']])
