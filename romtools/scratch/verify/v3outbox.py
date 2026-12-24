"""検証 572：ステージ3 の外の、壊れる部分（種類 0x00、処理 $82:F5F5）の、地図での位置と、当たりの箱の行を全部出す。
 python3 v3outbox.py"""
import sys, glob, os; sys.path[:0] = ['romtools']
from emu import Emu, ROM
r0 = open(ROM['v'], 'rb').read(); S = lambda v: v - 65536 if v > 32767 else v; e = Emu('v'); SEEN = {}
def rows(b):
    o = 0x18000 + b - 0x8000; L = []
    while True:
        w = [S(r0[o + j] | r0[o + j + 1] << 8) for j in (0, 2, 4, 6)]
        if w[0] & 1: return L
        L.append(w); o += 8
for p in sorted(glob.glob('assets/original/romdata/states/st_s3*.bin') + glob.glob('assets/original/romdata/states/st_sc11*.bin') + glob.glob('assets/original/romdata/states/st_sc07*.bin')):
    e.load(open(p, 'rb').read())
    for t in range(12):
        for _ in range(20): e.step(['RIGHT'])
        B = e.ram(); k = max(q for q in B if q <= 0x7E1578); m = B[k]; W = lambda a: m[0x7E0000 - k + a] | m[0x7E0001 - k + a] << 8
        for s in range(0x1578, 0x17BD, 0x3A):
            if W(s) == 0xF5F5:
                cam = [(S(W(a)), S(W(a + 2))) for a in (0x1986, 0x198A, 0x19A6, 0x19B2)]; key = (os.path.basename(p)[3:-4], s, W(s + 8))
                SEEN.setdefault(key, (S(W(s + 0x22)), S(W(s + 0x26)), W(s + 0xA), hex(W(s + 0x2E)), hex(W(s + 0x10)), t))
for k, v in sorted(SEEN.items()): print(k[0], '%04X' % k[1], '箱 %04X' % k[2], rows(k[2]), v)
