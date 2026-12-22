"""検証 341：レイノス 7b の艦（$6A18）の噴射が自機に効く範囲を、自機を艦からのずれへ置いて実機で測る。 python3 ly7bjet.py"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, s16, s32, D, SLOTS
e = emu(); e.load(open(D + 'st_scene7b.bin', 'rb').read()); e.run(1); m = mem(e)
def word(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
B = next(a for a in SLOTS if w16(m, a) == 0x6A18); st = e.em.get_state()
def test(dx, dy, n=16):
    e.em.set_state(st); hp = vx = 0
    for _ in range(n):
        m = mem(e); word(0xB03C, s16(w16(m, B + 0xC)) + dx); word(0xB038, s16(w16(m, B + 8)) + dy)
        e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); v0 = s32(m, 0xB04E); e.step([]); m = mem(e)
        hp += 100 - m[0xB044]; vx += s32(m, 0xB04E) - v0
    return int(hp), round(vx, 2)
for dy in (-60, -20, -10, -6, 0, 40, 84, 90, 100): print('縦', dy, '横 −300', test(-300, dy))
for dx in (-560, -530, -520, -430, -300, -230, -222, -210): print('横', dx, '縦 40', test(dx, 40))
