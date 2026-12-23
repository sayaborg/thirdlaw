# ヴァルケン ステージ3：隔壁（$82:BF52）の色の組の点滅を、画面の色で確かめる（検証 396 章）。使い方：python3 -W ignore romtools/scratch/verify/vwallblink.py
#  時計 $19C2 のビット 3 が 0 の間は組 0（＋0E＝0）… を f ごとに読み、隔壁の幅の中の赤〜橙の色を、組ごとに数える
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_at_40.bin', 'rb').read()); C = {}; Q = []
for f in range(96):
    e.step([]); m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]
    q = next((q for q in range(0x1200, 0x1A00, 2) if W(q) == 0xBF52 and W(q + 2) == 0x8283), None)
    if not q: continue
    s = e.em.get_screen(); p = W(q + 0xE) >> 9 & 7; Q.append((W(0x19C2) >> 3 & 1, p)); x, y = W(q + 0x22), W(q + 0x26)
    if f % 8 > 2: C.setdefault(p, []).append(collections.Counter(tuple(int(v) for v in c) for c in s[max(0, y):y + 130, x - 12:x + 12].reshape(-1, 3)))   # 替わった直後の 3 f は、画面が 1〜2 f 遅れるので数えない
print('（時計のビット 3, 色の組）→ f の数', dict(collections.Counter(Q)))
for p, L in sorted(C.items()):
    t = sum(L, collections.Counter()); print('組', p, 'f', len(L), '隔壁の幅 24・下へ 130 px の赤〜橙の色', [(k, round(v / len(L))) for k, v in t.most_common(60) if k[0] >= 160 and k[2] < 100 and k[0] > k[1] * 1.3])
