# レイノス：1 つの物の道すじ（処理・画面の横・縦・縦の速さ・＋17・＋2A・真下の地面まで）を実機で書く（検証 453 章）。使い方：python3 -W ignore lyhoptrack.py 状態 処理,処理… f [間]
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
from lygap import solid, s
e = emu(); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); H = [int(h, 16) for h in sys.argv[2].split(',')]; T = None; ev = int(sys.argv[4]) if len(sys.argv) > 4 else 8
for f in range(int(sys.argv[3])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); m = mem(e); txt = w16(m, 0xDA1A) | w16(m, 0xDA1C); e.step(['A'] if txt and f % 16 < 3 else []); m = mem(e); u = lambda a: w16(m, a) & 0xFFFF
    if T is None: T = next((a for a in range(0xB3A0, 0xB558, 0x2C) if u(a) in H), None)
    if T is None: continue
    if u(T) not in H: print('f', f, '処理 %04X で終わり' % u(T)); break
    x, y = s(u(T + 0xC)), s(u(T + 8)); g = next((((y + u(0xF098) + 16 * k) & ~15) + 16 - u(0xF098) - y for k in range(0, 16) if solid(m, x, y + 16 * k)), None)
    if f % ev == 0: print('f', f, '%04X' % u(T), '横', x, '縦', y, '速さ %.2f %.2f' % (s(u(T + 0x1E)) + u(T + 0x20) / 65536, s(u(T + 0x22)) + u(T + 0x24) / 65536), '＋17', u(T + 0x16) & 255, '＋2A', u(T + 0x2A), '地面まで', g)
