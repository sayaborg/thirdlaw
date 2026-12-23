"""検証 503：ヴァルケン・レイノスの自機の噴射の光を、押し方ごとに 1 f おきに並べる（実）。使い方：python3 vljetpic.py v|l 出力.png 状態:キー[:前の f] …
 キーは + でつなぐ。前の f だけ押してから 10 f を切り出す。自機を中心に 80×80 px を 2 倍"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from PIL import Image
g, out, rows = sys.argv[1], sys.argv[2], sys.argv[3:]; W, Z, N = 80, 2, 10; c = Image.new('RGB', (W * Z * N, W * Z * len(rows)))
if g == 'v':
    from emu import Emu
    e = Emu('v'); D = 'assets/original/romdata/states/'; R = lambda a: int.from_bytes(bytes(e.ram()[0x7E0000])[a:a + 2], 'little', signed=True)
    at = lambda: (R(0x14EC), R(0x14F0)); hold = lambda: e.data.memory.assign(0x7E14D4, '<u2', 400)
else:
    from leynos_watch import emu, mem, w16, s16, D
    e = emu(); R = lambda a: s16(w16(mem(e), a)); at = lambda: (R(0xB03C), R(0xB038) - 8)
    def hold(): e.data.memory.assign(0xFFB044, '|u1', 100); e.data.memory.assign(0xFF80A6, '>i2', 1); e.data.memory.assign(0xFFB722, '>i2', 100)
for r, s in enumerate(rows):
    st, k, n = (s.split(':') + ['30'])[:3]; e.load(open(D + st + '.bin', 'rb').read()); key = [q for q in k.split('+') if q]; P = []
    for f in range(int(n) + N):
        hold(); e.step(key if f else [])
        if f >= int(n):
            x, y = at(); P.append((x, y)); im = Image.fromarray(e.em.get_screen()).convert('RGB'); c.paste(im.crop((x - W // 2, y - W // 2, x + W // 2, y + W // 2)).resize((W * Z, W * Z), 0), ((f - int(n)) * W * Z, r * W * Z))
    print(s, P[0], P[-1])
c.save(out)
