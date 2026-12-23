# ヴァルケン場面 14：エースを先に倒し、残った飛ぶ部品（$82:DAD7 → DAE5）が消える f・その時の炎と音・落とす物（$82:E0FC）の有無を出す（検証 523 章）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); A = e.data.memory; F = {0x9A6E: '輪', 0x9D80: '1つ', 0x9DAB: '1つ動', 0x9DA8: '4つ飛ぶ', 0xE0FC: '★アイテム'}
e.load(open('assets/original/romdata/states/st_%s.bin' % sys.argv[1], 'rb').read()); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
SL = [a for a in range(0x1578, 0x17BC, 0x3A) if W(a)]; print({('%04X' % a): '%04X' % W(a) for a in SL}); b = {}; w0 = m[0x100]
for i in (0, 1): A.assign(0x1578 + 0x7E0000 + 0xA + i, '|u1', 255)
for f in range(400):
    A.assign(0x7E14D4, '<u2', 200); p = {a: W(a) for a in SL}; e.step([]); m = bytes(e.ram()[0x7E0000]); o = []
    for a in SL:
        if W(a) != p[a]: o.append('%04X:%04X→%04X' % (a, p[a], W(a)))
    for a in range(0x600, 0x1A00, 2):
        if W(a) in F and W(a + 2) >> 8 == 0x82 and b.get(a) != W(a): o.append(F[W(a)])
    b = {a: W(a) for a in range(0x600, 0x1A00, 2)}; w1 = m[0x100]
    while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; o.append('音%02x' % m[0x100 + w0])
    if o: print('f%d' % f, ' '.join(o)[:200])
