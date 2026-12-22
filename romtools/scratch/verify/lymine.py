# レイノス 7a の機雷（$68A8）に触れた時の傷を、触れたあとも動かない場合で測る（検証 323 章）。使い方：python3 romtools/scratch/verify/lymine.py [触れる横のずれ]
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + 'st_s7_far.bin', 'rb').read()); e.run(1); dx = int(sys.argv[1]) if len(sys.argv) > 1 else 0
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
def clear():
    for a in range(0xB3A0, 0xB558, 0x2C): put(a, 0)
for f in range(60):
    clear()
    for a in range(0xA950, 0xB030, 0x2C): put(a, 0)
    e.step([])
m = mem(e); byte(0xB044, 100); a = 0xB3A0
for o in range(0, 0x2C, 2): put(a + o, 0)
put(a, 0x68A8); put(a + 2, 0x27); put(a + 4, 0xC348); put(a + 8, w16(m, 0xB038)); put(a + 0xC, w16(m, 0xB03C) + dx); byte(a + 0x10, 2); hp = 100
for f in range(80):
    e.step([]); m = mem(e)
    for x in range(0xB3CC, 0xB558, 0x2C): put(x, 0)
    v = int(m[0xB044])
    if v != hp: print('f%d %+d' % (f, v - hp), end='  ')
    hp = v
print('| 残り', hp)
