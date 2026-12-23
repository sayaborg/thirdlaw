# ヴァルケン場面 6：相手の横を 1 px ずつ変えて 1〜3 f 進め、会話 9518 の出る境を実機で見る（検証 447 章）。先に入場の道すじ（画面の px と速さ）を出す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; e.load(open('assets/original/romdata/states/st_s6_start.bin', 'rb').read()); S0 = None
def foe(m): return next((s for s in range(0x1578, 0x17BC, 0x3A) if W(m, s) & 0xFFFF in (0xD348, 0xD381, 0xD3C1, 0xD3B9)), None)
for f in range(3445):
    m = bytes(e.ram()[0x7E0000]); s = foe(m)
    if s and W(m, s) & 0xFFFF == 0xD3B9 and S0 is None: S0 = e.em.get_state()
    e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if W(m, 0x1B7A) and f % 16 < 3 else []); m = bytes(e.ram()[0x7E0000]); s = foe(m)
    if s and (f % 6 == 0 or W(m, 0x1B7A)): print('f', f, '%04X' % (W(m, s) & 0xFFFF), '画面', W(m, s + 0x22), W(m, s + 0x26), '段', W(m, s + 0x28), '会話', W(m, 0x1B7A), '1C 1E', W(m, s + 0x1C), W(m, s + 0x1E))
for x in range(150, 300, 1):
    e.em.set_state(S0); m = bytes(e.ram()[0x7E0000]); s = foe(m); e.data.memory.assign(0x7E0000 + s + 0x22, '<u2', x); e.data.memory.assign(0x7E14D4, '<u2', 400); r = None
    for k in range(2):
        e.step([]); m = bytes(e.ram()[0x7E0000])
        if W(m, 0x1B7A) and r is None: r = k
    if x in (150, 299) or r != last: print('横', x, '会話の f', r, '段', W(m, s + 0x28), '7A', W(m, 0x7A))
    last = r
