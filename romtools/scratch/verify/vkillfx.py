# ヴァルケン：画面の中の敵の耐久を 0 にして、倒れた f から出る物（処理ごとの数）を数え、画面を撮る（検証 398 章）。画面は /tmp/kv.png にだけ書く
#  使い方：python3 -W ignore romtools/scratch/verify/vkillfx.py 状態…
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
e = Emu('v'); rows = []
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); done = set(); act = None
    for f in range(900):
        e.data.memory.assign(0x7E14D4, '|u1', 250); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        obj = {a: W(a) for a in range(0x600, 0x1A00, 2) if W(a + 2) == 0x8283 and W(a) >= 0x8000}
        if act:
            t, q, h, b, L, I, c = act; L.append({a: (v, W(a + 6), S(a + 0x22), S(a + 0x26)) for a, v in obj.items() if b.get(a) != v}); I.append(Image.fromarray(e.em.get_screen()))
            if len(L) > 60: rows.append((st, h, L, I, c)); act = None
        elif f > 20 and f % 20 == 0:
            q = next((a for a, v in obj.items() if a >= 0x1200 and a != 0x14CA and v >= 0xA000 and W(a + 0x2A) >= 0x8000 and v not in done and 30 < S(a + 0x22) < 226 and 30 < S(a + 0x26) < 200 and 0 < S(a + 0xA)), None)
            if q: done.add(obj[q]); act = (f, q, obj[q], obj, [], [], (S(q + 0x22), S(q + 0x26))); e.data.memory.assign(0x7E0000 + q + 0xA, '|u1', 0); e.data.memory.assign(0x7E0000 + q + 0xB, '|u1', 0)
        e.step((['RIGHT'] if f % 90 < 40 else []) + (['A'] if f % 40 < 3 else []))
for st, h, L, I, c in rows:
    C = [collections.Counter('%04X' % v[0] for v in d.values()) for d in L]; print(st, '倒した処理 %04X' % h, c)
    for k in (1, 2, 4, 8, 16, 24, 32, 40, 48, 60): print('  +%d' % k, dict(C[k].most_common(6)))
o = Image.new('RGB', (8 * 154, max(1, len(rows)) * 154))
for j, (st, h, L, I, c) in enumerate(rows):
    for i, k in enumerate((0, 2, 5, 9, 14, 20, 28, 40)): x, y = min(max(c[0] - 75, 0), 106), min(max(c[1] - 75, 0), 74); o.paste(I[k].crop((x, y, x + 150, y + 150)), (i * 154, j * 154))
o.save('/tmp/kv.png')
