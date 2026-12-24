# ヴァルケン：ステージ1 の最後の敵の砲台（処理 $82:A019）が床ではね返る所（$82:A059 → $82:E9AA）を数える（検証 593 章）。使い方：python3 vgunfloor.py 状態 f 数 [縦の目標を画面のこの値に書きつづける]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
S, F = sys.argv[1], int(sys.argv[2]); T = int(sys.argv[3]) if len(sys.argv) > 3 else None
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read())
w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v
p = {}; n = 0; mx = {}; cam = set()
for f in range(F):
    w16(0x14D4, 200); r = e.ram()[0x7E0000]; L = [a for a in range(0x1578, 0x17BC, 0x3A) if W(r, a) == 0xA019]
    if T is not None: [w16(a + 0x38, T) for a in L]
    e.step([]); r = e.ram()[0x7E0000]; cam.add((W(r, 0x19CC), W(r, 0x19CE)))
    for a in L:
        if W(r, a) != 0xA019: p.pop(a, 0); continue
        v = sg(W(r, a + 0x1E)) + W(r, a + 0x1C) / 65536; y = sg(W(r, a + 0x26)); mx[a] = max(mx.get(a, -999), y)
        if a in p and p[a][0] > 0.3 and v < -0.2 and abs(v + p[a][0]) < 0.2: n += 1; print('  f', f, hex(a), '縦の速さ %.2f → %.2f' % (p[a][0], v), '画面の縦', y, '地図の縦', y + W(r, 0x19CE))
        p[a] = (v, y)
print(S, '目標', T, 'はね返り', n, 'いちばん下（画面の縦）', {hex(k): v for k, v in mx.items()}, '画面の左上', sorted(cam)[:3], sorted(cam)[-1])
