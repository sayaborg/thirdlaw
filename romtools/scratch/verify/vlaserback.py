# ヴァルケン：LASER の力を 4 にし、替えて長く待ってから持ち直すと、何 f で満ちるか（検証 422 章）。使い方：python3 romtools/scratch/verify/vlaserback.py 状態
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
for lv in (1, 2, 3):
    e.load(b); e.step([]); [poke(0x66 + 2 * i, lv if i == 1 else int(i == 0)) for i in range(5)]
    while W(0x1F0) != 0: e.step(['X']); [e.step([]) for _ in range(30)]
    poke(0x5E, 4); [e.step([]) for _ in range(120)]; v0 = W(0x5E); t = None
    for f in range(90):
        e.step(['X'] if f == 0 else []); s = W(0x1F0)
        if s == 1 and t is None: t = f
        if W(0x5E) == 40: break
    print(sys.argv[1], 'レベル', lv, '替えて 120 f 待った後の力', v0, '選んだ f', t, '満ちた f', f)
