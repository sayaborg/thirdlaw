# レイノス2 任務 7：時計 60 のあと、下へ引く段が 4 に上がると自機のまわりに出る物 $060350B0（→ $06036F58）を実機で見る（検証 450.4）。使い方：python3 l2m7wind.py f 数 [絵の行き先]
import sys, ctypes as C; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); e.run(1)
s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000; P = OT + 360
def pokeL16(a, v):
    for k, b in ((0, v >> 8 & 255), (1, v & 255)): C.memmove(e.L.retro_get_memory_data(2) + ((a + k - 0x00200000) ^ 1), bytes([b]), 1)
old = {}; t0 = None; born = []; life = []
for f in range(int(sys.argv[1])):
    if f == 200: pokeL16(0x002FFC4C, 59)
    e.poke8(P + 0x1C, 2); e.poke8(P + 0x1D, 188); e.step(['START'] if e.peek16(0x06018A58) & 0xFF00 and f % 20 < 10 else [])
    now = {n for n in range(200) if e.peek16(OT + 120 * n + 4) == 0x0603 and e.peek16(OT + 120 * n + 6) in (0x6F58,)}
    for n in now:
        if n not in old:
            old[n] = f; q = OT + 120 * n; born.append((f, (s16(q + 0x20) - s16(P + 0x20)) / 16, (s16(q + 0x22) - s16(P + 0x22)) / 16, s16(q + 0x10) / 16, s16(q + 0x12) / 16))
            if len(born) <= 6: print('出た', born[-1])
    for n in list(old):
        if n not in now: life.append(f - old.pop(n))
    if f % 600 == 0: print('f', f, '時計', e.peekL16(0x002FFC4C), '出た数', len(born), '自機の縦', s16(P + 0x22) / 16)
    if len(born) == 200 and len(sys.argv) > 2: e.img().save(sys.argv[2])
print('出た数', len(born), '始め f', born[0][0] if born else None, '横の幅', (min(b[1] for b in born), max(b[1] for b in born)) if born else '', '命 f', sorted(set(life))[:12])
