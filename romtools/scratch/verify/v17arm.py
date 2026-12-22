"""検証 341：場面 17 の部品 $DD1D（箱 $C99A）の、弾が当たらなかった所（339 章）を、自機の位置・縦を変えて測り直す。 python3 v17arm.py"""
import sys, struct; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc17_play.bin', 'rb').read())
R = lambda: e.ram()[0x7E0000]; W = lambda m, a: m[a] | m[a + 1] << 8; S = lambda m, a: (W(m, a) ^ 0x8000) - 0x8000
def P(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', v >> 8 & 255)
t = 0
while not [a for a in range(0x10F0, 0x1286, 0x3A) if W(R(), a) and S(R(), a + 10) > 0]: e.step(['Y'] if t % 3 == 0 else []); t += 1
st = e.em.get_state()
B = [(a, S(R(), a + 0x22), S(R(), a + 0x26), '%04X' % W(R(), a)) for a in range(0x1578, 0x17BC, 0x3A) if W(R(), a)]; print('自機', S(R(), 0x14EC), S(R(), 0x14F0), B)
def hit(dx, dy, px=None):
    e.em.set_state(st); m = R(); s = next(a for a in range(0x1578, 0x17BC, 0x3A) if W(m, a) == 0xDD1D); P(0x14D4, 256)
    if px is not None: P(0x14EC, px); P(0x14F0, 40)
    bl = [a for a in range(0x10F0, 0x1286, 0x3A) if W(m, a) and S(m, a + 10) > 0]
    for c in bl[1:]: P(c, 0)
    a = bl[0]; [P(a + o, 0) for o in (0x18, 0x1A, 0x1C, 0x1E)]; P(a + 0x22, S(m, s + 0x22) + dx); P(a + 0x26, S(m, s + 0x26) + dy)
    h0 = {q: S(m, q + 10) for q in range(0x1578, 0x17BC, 0x3A) if W(m, q)}; e.step([]); m = R()
    d = [('%04X' % W(m, q)) for q in h0 if S(m, q + 10) < h0[q]]; return ','.join(d) or ('弾が消えた' if not W(m, a) or S(m, a + 10) <= 0 else '・')
for px in (None, 200):
    for dy in (0, -14): print('自機', px, '縦', dy, ' '.join('%d:%s' % (x, hit(x, dy, px)) for x in range(0, 145, 8)))
