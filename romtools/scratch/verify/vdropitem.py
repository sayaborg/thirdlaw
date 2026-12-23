# ヴァルケン：倒すと中身の箱（$84:D599 → 処理 $82:E0FC）を落とす物を倒し、出た物の種類（＋2C）・画面の位置・消えるまでの f と、自機を重ねた時の耐久の変わりを出す（検証 520 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vdropitem.py 状態 処理 [f 数]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st, hh = sys.argv[1], int(sys.argv[2], 16); L = int(sys.argv[3]) if len(sys.argv) > 3 else 420
e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); A = e.data.memory
for touch in (0, 1):
    e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); e.step([]); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    q = next((a for a in range(0x1578, 0x17BC, 0x3A) if W(a) == hh), None)
    if q is None: print('いない'); break
    for i in (0, 1): A.assign(0x7E0000 + q + 0xA + i, '|u1', 255)
    A.assign(0x7E14D4, '<u2', 60); out = []; born = None; end = 0; hp0 = 60
    for f in range(L):
        e.step([]); m = bytes(e.ram()[0x7E0000]); s = next((a for a in range(0x500, 0x1A00, 2) if W(a) == 0xE0FC and W(a + 2) >> 8 == 0x82), None)
        if s and born is None: born = f; out.append('f%d に出た 枠 %04X 種類 +2C=%d' % (f, s, S(s + 0x2C)))
        if born is not None and not s and not end: out.append('f%d に消えた' % f); end = f
        if s and f % 20 == 0: out.append('(%d,%d)' % (S(s + 0x22), S(s + 0x26)))
        if s and touch:
            for o in (0x22, 0x26): A.assign(0x7E0000 + s + o, '<i2', S(0x14CA + o))
        if end and f > end + 90: break
        h = S(0x14D4)
        if h != hp0: out.append('f%d 自機の耐久 %d→%d' % (f, hp0, h)); hp0 = h
    print(st, hh and '%04X' % hh, '重ねる' if touch else 'そのまま', ' '.join(out), flush=True)
