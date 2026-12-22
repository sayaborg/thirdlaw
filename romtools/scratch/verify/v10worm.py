"""検証 342：ヴァルケン場面 10 の長い敵（種類 58。頭 $82:CA2A・体 $82:CA85）が触れた時の、傷・間・押す速さ・範囲を実機で測る。 python3 v10worm.py 状態 [f] [右へ進む=1]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); F = int(sys.argv[2]); go = len(sys.argv) > 3
R = lambda: e.ram()[0x7E0000]; w = lambda r, a: struct.unpack_from('<h', r, a)[0]; fx = lambda r, a: w(r, a + 2) + (w(r, a) & 0xFFFF) / 65536
def P(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', v >> 8 & 255)
n = 0; first = None
for f in range(F):
    P(0x14D4, 512); r = R(); v0 = (fx(r, 0x14E2), fx(r, 0x14E6)); pp = (w(r, 0x14EC), w(r, 0x14F0))
    seen = [(a, w(r, a) & 0xFFFF, w(r, a + 0x22), w(r, a + 0x26), w(r, a + 0x12)) for a in range(0x0600, 0x1A00, 2) if w(r, a) & 0xFFFF in (0xCA2A, 0xCA85) and w(r, a + 2) & 0xFFFF == 0x8283]
    if seen and first is None: first = f; print('出た f', f, [('%04X' % h, x, y) for a, h, x, y, t in seen], '自機', pp)
    e.step((['RIGHT'] + (['B'] if f % 60 < 40 else [])) if go and first is None else (['B'] if f % 24 < 2 and first is None else [])); r = R(); d = 512 - w(r, 0x14D4)
    if d and first is not None:
        near = [('%04X' % h, x - pp[0], y - pp[1], t & 7) for a, h, x, y, t in seen if abs(x - pp[0]) < 40 and abs(y - pp[1]) < 50]
        print(f, '傷', d, '速さ', tuple(round(q, 2) for q in v0), '→', (round(fx(r, 0x14E2), 2), round(fx(r, 0x14E6), 2)), '近い節（自機から・数え）', near); n += 1
        if n > 24: break
print('節の数の最大', len(seen), '画面', w(R(), 0x19CC), w(R(), 0x19CE), pp)
