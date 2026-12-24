"""検証 573：壊せる区画（種類 0x00）が倒れた時の、2 つ目の書きかえ（物の ＋0E の並び。$82:F619〜F649）。副番号ごとに、書く所・ますの番号・当たりが今の地図と変わるか。
 python3 v3extra.py"""
import sys, json, numpy as np; sys.path[:0] = ['romtools', 'tools']
from emu import Emu, ROM
r = open(ROM['v'], 'rb').read(); S = lambda v: v - 65536 if v > 32767 else v
w = lambda b, a: r[(b & 127) * 0x8000 + (a & 0x7FFF)] | r[(b & 127) * 0x8000 + (a & 0x7FFF) + 1] << 8
O = json.load(open('assets/original/romdata/scenes/objects.json'))
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_dome.bin', 'rb').read()); e.step([]); ram = e.ram(); m = bytes(ram[0x7E0000]); m = m if len(m) > 0x10000 else m + bytes(ram[0x7F0000])
A = np.load('assets/original/romdata/scenes/scene_02_attr.npy')
for sub in range(0, 18, 2):
    p = w(0x83, 0xEDFA + sub); L = []
    if p:
        while w(0x83, p): L.append((S(w(0x83, p)), S(w(0x83, p + 2)), w(0x83, p + 4))); p += 6
    print('副番号', sub, L)
    for dx, dy, t in L:
        C = []
        while w(0x85, t) < 0x8000: C.append((w(0x85, t), S(w(0x85, t + 2)), S(w(0x85, t + 4)))); t += 6
        for i, o in enumerate(O['2']):
            if o[0] == 0 and o[3] == sub:
                q = [(n, (o[1] + dx + a) // 16, (o[2] + dy + b) // 16) for n, a, b in C]
                print('  ', o[1:3], ' '.join('ます%d,%d %d:当%02X→%02X' % (c, y, n, A[y, c], m[0x11112 + n]) for n, c, y in q))
