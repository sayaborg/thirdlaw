# ヴァルケン ステージ2 の射出機 $82:AD22：撃つ前に寄ってくる光の粒 $82:AD9D（検証 470.3）。枠 1 つを射出機に替え、粒の点を f ごとに書く。使い方：python3 v2gather.py [絵の出力先]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
e = Emu('v'); w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xffff); W = lambda m, a: struct.unpack_from('<h', m, a)[0]
e.load(open('assets/original/romdata/states/st_s2_right_bot.bin', 'rb').read()); m = bytes(e.ram()[0x7E0000])
b = 0x1578   # 敵の枠の 1 つ目を射出機に替える
for i in range(0, 0x3A, 2): w(b + i, 0)
for o, v in ((2, 0x8283), (6, 0x9B42), (0xA, 8192), (0x22, 180), (0x26, 110), (0x12, 0), (0, 0xAD22)): w(b + o, v)
P = {}; shot = []; G = []
for f in range(560):
    m = bytes(e.ram()[0x7E0000]); w(0x14D4, 250); w(b + 0x22, 180); w(b + 0x26, 110)
    for q in range(0x600, 0x1A00, 2):
        if m[q + 2] == 0x83 and m[q + 3] in (0x82, 0x84):
            h = W(m, q) & 0xffff
            if h == 0xAD9D: P.setdefault(q, []).append((f, W(m, q + 0x22), W(m, q + 0x26), W(m, q + 0x36), W(m, q + 0x38)))
            if h == 0xAD4D and (not shot or f - shot[-1] > 60): shot.append(f)
    if f % 40 == 30: G.append(Image.fromarray(e.em.get_screen()))
    e.step([])
n = [];
for q, t in P.items():
    s = [t[0]]
    for a in t[1:]:
        if a[0] != s[-1][0] + 1: n.append(s); s = []
        s.append(a)
    n.append(s)
n.sort(); print('弾の出た f', shot); print('粒の数', len(n), '出た f', [s[0][0] for s in n][:60]); print('居る f 数', [len(s) for s in n][:40])
for s in n[:6]: print('出た点（射出機から）', s[0][1] - s[0][3], s[0][2] - s[0][4], '終わり', s[-1][1] - s[-1][3], s[-1][2] - s[-1][4], '点', [(a[1], a[2]) for a in s[::8]])
if len(sys.argv) > 1:
    a, c = G[0].size; g = Image.new('RGB', (a * 4, c * 3))
    for i, p in enumerate(G[:12]): g.paste(p, (i % 4 * a, i // 4 * c))
    g.save(sys.argv[1])
