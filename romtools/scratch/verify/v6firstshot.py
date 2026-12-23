# ヴァルケン場面 6 の一騎打ちの敵（処理の組 $83:BBB9）の、出てから武器の数え ＋30・表の位置 ＋32 と、ねらう弾 $82:A550 が出る f（検証 437 章）。使い方：python3 romtools/scratch/verify/v6firstshot.py 状態 f
import sys, struct; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read()); F = int(sys.argv[2])
rd = lambda r, a: struct.unpack_from('<H', r, a)[0]; born = None; last = None; sh = set()
for f in range(F):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step(['A'] if f % 40 < 2 else []); r = bytes(e.ram()[0x7E0000])
    now = {o for o in range(0x1286, 0x14CA, 0x3A) if rd(r, o) == 0xA550}; o = next((o for o in range(0x1578, 0x17F6, 0x3A) if rd(r, o) and rd(r, o + 0x2A) == 0xBBB9), None)
    if o is None: born = None; last = None; sh = now; continue
    if born is None: born = f; print('出た f', f, '時計', rd(r, 0x19C2), '段 %04X' % rd(r, o), '＋30', rd(r, o + 0x30), '＋32 %04X' % rd(r, o + 0x32))
    k = (rd(r, o), rd(r, o + 0x32))
    if k != last: print(' f', f - born, '時計', rd(r, 0x19C2), '段 %04X' % k[0], '＋30', rd(r, o + 0x30), '＋32 %04X' % k[1], '位置', rd(r, o + 0x22), rd(r, o + 0x26))
    if now - sh: print('   弾 f', f - born, '時計', rd(r, 0x19C2))
    last = k; sh = now
