# ヴァルケン場面 10・12・16：物の ＋06 の語の絵（実機の VRAM から）と、試作の絵を比べる（検証 393 章）。使い方：python3 -W ignore … [比べた図の出力先.png]
#  物を画面に見つけた f の VRAM で、語の絵（描く処理が $8121 なら 16×16、$809F なら 32×32）を描く。試作の絵の px が、どれだけ同じ色で入っているかと、入っていない px の数を出す
import sys, json, base64, io, struct; sys.path[:0] = ['romtools']
from PIL import Image
from emu import Emu
import valken_shots as V
R = 'assets/original/'; art = json.load(open(R + 'art.json')); e = Emu('v'); C = []
for name, st, h in (('v10mine', 'st_sc10_mid', 0xCBFD), ('v12inf', 'st_sc12_play', 0xC183), ('v16mine', 'st_sc16_play', 0xF8BA)):
    a = Image.open(io.BytesIO(base64.b64decode(art['vx_' + name].split(',')[1]))).convert('RGBA'); e.load(open(R + 'romdata/states/%s.bin' % st, 'rb').read()); seen = {}
    for f in range(700):
        e.data.memory.assign(0x7E14D4, '|u1', 250); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step(['RIGHT', 'B'] if f % 90 < 45 else ['RIGHT']); m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]
        for q in range(0x600, 0x1A00, 2):
            if W(q + 2) in (0x8283, 0x8483) and W(q) == h and W(q + 6) and 16 < W(q + 0x22) < 240 and W(q + 0x26) < 200 and (W(q + 6) & ~0xC000) not in seen:
                P = V.parse2(e.save())
                if sum(sum(V.rgb555(c)) for c in P['cg'][129:255]) > 12000: seen[W(q + 6) & ~0xC000] = [V.one(P, W(q + 6) & ~0xC000, n) for n in (2, 4)]
        if len(seen) >= 8: break
    A = [(x, y, a.getpixel((x, y))[:3]) for y in range(a.height) for x in range(a.width) if a.getpixel((x, y))[3]]; best = (0,)
    for w, G in seen.items():
        for b in G:
            for fl in (0, 1):
                g = b.transpose(Image.FLIP_LEFT_RIGHT) if fl else b; px = g.load()
                for oy in range(-a.height, g.height):
                    for ox in range(-a.width, g.width):
                        s = sum(1 for x, y, c in A if 0 <= x + ox < g.width and 0 <= y + oy < g.height and px[x + ox, y + oy][3] and px[x + ox, y + oy][:3] == c)
                        if s > best[0]: best = (s, '%04X' % w, g.size, '返し' if fl else '', (ox, oy), sum(1 for p in g.getdata() if p[3]), g)
    print(name, '試作の絵', a.size, 'px', len(A), '見た語', ['%04X' % w for w in seen], '同じ px', best[0], '合う語', *best[1:6]); C.append((a, best[-1] if len(best) > 1 else None, [G[0] for G in seen.values()]))
if len(sys.argv) > 1:
    im = Image.new('RGB', (900, 480), (90, 90, 130))
    for r, (a, b, S) in enumerate(C):
        x = 4
        for g in [a, b] + S:
            if g: g = g.resize((g.width * 5, g.height * 5), 0); im.paste(g, (x, r * 160), g); x += g.width + 12
    im.save(sys.argv[1])
