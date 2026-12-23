# ヴァルケン場面 17：飛ぶ弾（$82:DFA4 → $82:DFCD → $82:DFF9）の絵を、実機の画面から切り出して並べる（検証 509）。使い方：python3 v17flypic.py 出力.png。切り出した絵は docs に置かない
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
e = Emu('v'); U = lambda m, a: struct.unpack_from('<H', m, a)[0]; S = lambda m, a: struct.unpack_from('<h', m, a)[0]; wr = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
e.load(open('assets/original/romdata/states/st_sc17_fight.bin', 'rb').read()); c = Image.new('RGB', (8 * 96, 8 * 96)); k = 0; seen = {}; age = {}
for f in range(2200):
    m = bytes(e.ram()[0x7E0000]); wr(0x14D4, 400); wr(0x14EC, 60 + f // 90 % 3 * 60); wr(0x14F0, 100)
    if f == 700: wr(0x16D4 + 0xA, -1)
    e.step((['A'] if f % 16 < 3 else []) if S(m, 0x1B7A) else []); m = bytes(e.ram()[0x7E0000]); im = None
    for s in range(0x1286, 0x14CA, 0x3A):
        h = U(m, s); x, y = S(m, s + 0x22), S(m, s + 0x26); q = (h, U(m, s + 6))
        if h not in (0xDFA4, 0xDFCD, 0xDFF9): age[s] = 0; continue
        age[s] = age.get(s, 0) + 1
        if age[s] % 9 or k >= 64 or not (0 <= x < 256 and 0 <= y < 224) or seen.get(q, 0) >= 2: continue
        seen[q] = seen.get(q, 0) + 1; im = im or Image.fromarray(e.em.get_screen()); c.paste(im.crop((x - 16, y - 16, x + 16, y + 16)).resize((96, 96), 0), (k % 8 * 96, k // 8 * 96)); print(k, 'f', f, '%04X 語 %04X 向き %02X 色 %04X' % (*q, U(m, s + 0x2A) & 255, U(m, s + 0xE)), '出てから', age[s], 'f'); k += 1
c.save(sys.argv[1])
