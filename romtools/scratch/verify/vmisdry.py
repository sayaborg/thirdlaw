# ヴァルケン：MISSILE の残り 0 で押し続けた時の音の頼み（検証 420.2 の続き）。使い方：python3 -W ignore romtools/scratch/verify/vmisdry.py
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st = (sys.argv + ['st_sc10_play'])[1]; ram = lambda: bytes(e.ram()[0x7E0000])
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def run(keys, n):
    F = []
    for f in range(n):
        W(0x14D4, 256); w0 = ram()[0x100]; e.step(keys); m = ram(); w1 = m[0x100]
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; F.append('%d:%02X' % (f, m[0x100 + w0]))
    return F
e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); W(0x6A, 1); n = 0
while ram()[0x1F0] != 2 and n < 16: run(['X'], 1); run([], 14); n += 1
W(0x60, 1); run([], 60)
print('武器', ram()[0x1F0]); f = run(['Y'], 300); print('300 f 押す：24 は', sum(x.endswith(':24') for x in f), '回', f[:40]); print('離す', run([], 40)); print('1 f だけ押す', run(['Y'], 1), run([], 30))
