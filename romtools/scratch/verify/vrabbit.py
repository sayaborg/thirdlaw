# ヴァルケン場面 10 の種類 5A（$82:CDBC・$82:CDA4）を実機に置いて、跳ねる間と高さと速さを測る（検証 394 章）。使い方：python3 -W ignore … [出力.png]
#  出す処理 $84:BF48 と同じ値をひな形 $83:B7EA から入れ、地面の上（画面の (x, y)）に置く。自機は動かさない。画面の図は docs/ に置かない
import sys, struct; sys.path[:0] = ['romtools']
from PIL import Image
import emu
from emu import Emu
rom = open(emu.ROM['v'] if isinstance(emu.ROM, dict) else emu.ROM, 'rb').read(); rom = rom[512:] if len(rom) % 0x8000 == 512 else rom
P = lambda a: 3 * 0x8000 + (a & 0x7FFF); e = Emu('v')
print('組 $83:B7FC', ['%04X' % v for v in struct.unpack_from('<14H', rom, P(0xB7FC))], 'ひな形', ['%04X' % v for v in struct.unpack_from('<9H', rom, P(0xB7EA))])
im = Image.new('RGB', (1240, 250)); k = 0
for sx in (150, 200, 120):
    e.load(open('assets/original/romdata/states/st_sc10_play.bin', 'rb').read()); e.run(2); m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]
    s = next(q for q in range(0x1578, 0x1800, 0x3A) if W(q) == 0)
    def w16(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0001 + a, '|u1', v >> 8 & 255)
    for i in range(0, 0x3A, 2): w16(s + i, 0)
    for i in range(9): w16(s + 2 * i, struct.unpack_from('<H', rom, P(0xB7EA) + 2 * i)[0])
    for a, v in ((0x2A, 0xB7FC), (0x32, 0x100), (0x12, 0x20), (0x22, sx), (0x26, 60)): w16(s + a, v)
    T = []
    for f in range(400):
        e.step([]); m = bytes(e.ram()[0x7E0000]); h = W(s)
        if h not in (0xCDA4, 0xCDBC): print('消えた f', f, '%04X' % h); break
        X, Y = W(s + 0x22) - 65536 * (W(s + 0x22) > 32767) + W(0x19CC), W(s + 0x26) - 65536 * (W(s + 0x26) > 32767) + W(0x19CE); T.append((f, h, X, Y, W(s + 6), W(s + 0xE), W(s + 0x32)))
        if k < 5 and f > 40 and f % 17 == 0 and len(sys.argv) > 1: x, y = W(s + 0x22), W(s + 0x26); im.paste(Image.fromarray(e.em.get_screen()).convert('RGB').crop((x - 30, y - 30, x + 30, y + 30)).resize((240, 240), 0), (k * 248, 0)); k += 1
    seg = []
    for t in T:
        if not seg or seg[-1][0][1] != t[1]: seg.append([t])
        else: seg[-1].append(t)
    for g in seg: print('置いた横', sx, 'f%d〜%d' % (g[0][0], g[-1][0]), '空中' if g[0][1] == 0xCDA4 else '地上', len(g), 'f 横', g[0][2], '→', g[-1][2], '縦の幅', max(t[3] for t in g) - min(t[3] for t in g), '語', sorted({'%04X' % t[4] for t in g}), '向き', sorted({'%04X' % t[6] for t in g}))
if len(sys.argv) > 1: im.save(sys.argv[1])
