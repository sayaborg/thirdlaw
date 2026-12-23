# ヴァルケン：LASER を撃って力を減らし、替えて k f 後に戻した時、いつ満ちるか（検証 423 章）。使い方：python3 romtools/scratch/verify/vlaserquick.py 状態
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
for k in (None, 4, 8, 16, 30):
    e.load(b); e.step([]); [poke(0x66 + 2 * i, int(i < 2)) for i in range(5)]
    n = 0; out = None
    while W(0x1F0) != 1 and n < 6: e.step(['X']); [e.step([]) for _ in range(30)]; n += 1
    for _ in range(110): e.step(['Y'])
    e.step([]); v0 = W(0x5E); L = []; p = v0; f1 = None
    for f in range(140):
        w = W(0x1F0); out = f if out is None and w == 0 else out; press = k is not None and f % 4 == 0 and (w == 1 and out is None or w == 0 and f - out >= k); e.step(['X'] if press else [])   # 替わるまで 4 f おきに押す
        c = (W(0x1F0), W(0x5E))
        if not L or c != L[-1][1:]: L.append((f,) + c)
        if c == (1, 40) and (k is None or out is not None): break
    print(sys.argv[1], '戻すまで', k, '離した時の力', v0, '（f, 武器, 力）', L, flush=True)
