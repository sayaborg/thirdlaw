# レイノス2：状態から step f おきに n 枚撮って横に並べる。開発版の側は l2filmdev.py（同じ所に自機と敵を置き、上下に合わせる）。 python3 l2filmrom.py 出力先 枚数 step 状態 …
import sys, json; sys.path.insert(0, 'romtools')
from PIL import Image
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
out, n, step = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); e = Sat(); e.run(2)
P = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); S = lambda v: v - 65536 if v > 32767 else v; T = 0x06018824
for st in sys.argv[4:]:
    e.load(open(SATURN_SAVE / (st + '.st'), 'rb').read()); e.run(4); q = Image.new('RGB', (352 * n, 240))
    r = dict(st=st, n=e.peekL8(0x002FFC19) + 1, gl=e.peekL8(0x002FFC00), x=P(0x060189FC) / 16, y=P(0x06018A00) / 16, z=S(e.peek16(0x06018A14)), step=step, count=n)
    r['objs'] = [['%08X' % P(T + 120 * k + 4), S(e.peek16(T + 120 * k + 0x20)) / 16 - 1024, S(e.peek16(T + 120 * k + 0x22)) / 16 - 1024] for k in range(81, 113) if P(T + 120 * k + 4)]
    for i in range(n):
        q.paste(e.img().convert('RGB').resize((352, 240), 0), (352 * i, 0))
        for _ in range(step): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step([])
    q.save(f'{out}/{st}_film.png'); json.dump(r, open(f'{out}/{st}_film.json', 'w')); print(st, r['n'], r['x'], r['y'], r['z'], flush=True)
