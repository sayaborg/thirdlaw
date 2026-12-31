# レイノス2：任務の始まりから右を押し続け、自機が決めた距離だけ進むごとに撮る（会話は送る）。開発版の側は l2walkdev.py。 python3 l2walkrom.py 出力先 任務 距離,距離,… [上限 f]
import sys, json; sys.path.insert(0, 'romtools')
from PIL import Image
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
out, n, D = sys.argv[1], int(sys.argv[2]), [int(v) for v in sys.argv[3].split(',')]; lim = int(sys.argv[4]) if len(sys.argv) > 4 else 3000
e = Sat(); e.run(2); e.load(open(SATURN_SAVE / f'l2_begin_m{n}.st', 'rb').read()); e.run(4)
P = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); S = lambda v: v - 65536 if v > 32767 else v; T = 0x06018824
x0 = P(0x060189FC) / 16; q = Image.new('RGB', (352 * len(D), 240)); L = []; i = 0; still = 0; last = x0
for f in range(lim):
    x = P(0x060189FC) / 16
    if x - x0 >= D[i]:
        q.paste(e.img().convert('RGB').resize((352, 240), 0), (352 * i, 0)); C = {}
        for k in range(81, 113):
            a = T + 120 * k; h = P(a + 4)
            if h: C.setdefault('%06X' % (h & 0xffffff), []).append([round(S(e.peek16(a + 0x20)) / 16 - 1024), round(S(e.peek16(a + 0x22)) / 16 - 1024)])
        L.append([f, round(x - x0), C]); print(D[i], f, C, flush=True); i += 1
        if i == len(D): break
    still = still + 1 if abs(x - last) < .1 else 0; last = x
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(['RIGHT'] + (['B'] if still > 20 and f % 16 < 4 else []))
print('終わり f', f, 'x', x - x0); q.save(f'{out}/walk{n}.png'); json.dump(dict(n=n, D=D, L=L, x0=x0), open(f'{out}/walk{n}.json', 'w'))
