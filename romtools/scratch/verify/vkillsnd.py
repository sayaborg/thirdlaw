# ヴァルケン：画面の中の敵の耐久を 0 にして、そのあと 30 f に効果音の待ち行列へ入った番号を、倒す前の 30 f と並べて数える（検証 401 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vkillsnd.py [状態 …]
import sys, collections, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'
def ram(): return bytes(e.ram()[0x7E0000])
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
h = lambda m, a: struct.unpack_from('<h', m, a)[0]
def run(n):
    C = collections.Counter()
    for f in range(n):
        W(0x14D4, 256); w0 = ram()[0x100]; e.step([]); m = ram(); w1 = m[0x100]
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; C['%02X' % m[0x100 + w0]] += 1
    return dict(C)
for st in sys.argv[1:]:
    e.load(open(S + st + '.bin', 'rb').read()); done = set()
    for r in range(8):
        a0 = run(30); m = ram()
        L = [b for b in range(0x1578, 0x17BC, 0x3A) if h(m, b) and h(m, b + 0xA) > 0 and 0 < h(m, b + 0x22) < 256 and 0 < h(m, b + 0x26) < 224 and (h(m, b) & 0xFFFF) not in done]
        if not L: continue
        b = L[0]; H = h(m, b) & 0xFFFF; done.add(H); W(b + 0xA, 0); print(st, '処理 %04X 組 %02X' % (H, h(m, b + 0x2A) & 0xFF), '前', a0, '倒した後', run(30), flush=True)
