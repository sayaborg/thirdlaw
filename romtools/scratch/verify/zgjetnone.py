"""検証 503：無重力で自機が動く間に、噴射の光の絵が出るかを数える（ヴァルケン：物の絵 $04C・32×32・色の組 2。レイノス：自機の後ろ 28×28 px の炎の色の px 数）。比べる相手に、重さのある面で跳んで噴く時も数える。使い方：python3 zgjetnone.py v|l"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify', 'tools']
import numpy as np
KEYS = ['RIGHT', 'LEFT', 'UP', 'DOWN', 'B', 'B+UP']
if sys.argv[1] == 'v':
    from emu import Emu
    from valken_shots import parse2, obj_list
    e = Emu('v')
    for st, ks in (('st_sc12_play', ['B']), ('st_s2_inside', KEYS), ('st_sc02_23', KEYS), ('st_sc08_play', KEYS), ('st_sc05_play', KEYS)):
        try: raw = open('assets/original/romdata/states/%s.bin' % st, 'rb').read()
        except FileNotFoundError: print(st, '状態無し'); continue
        for k in ks:
            e.load(raw); n = 0; b = bytes(e.ram()[0x7E0000]); p0 = [int.from_bytes(b[a:a + 2], 'little') for a in (0x14EC, 0x14F0, 0x19CC, 0x19CE)]
            for f in range(120): e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(k.split('+') if f >= 10 else []); n += any((o['name'], o['size'], o['pal']) == (0x4C, 32, 2) for o in obj_list(parse2(e.save()), 3))
            b = bytes(e.ram()[0x7E0000]); p1 = [int.from_bytes(b[a:a + 2], 'little') for a in (0x14EC, 0x14F0, 0x19CC, 0x19CE)]; print(st, k, '光の出た f', n, '/ 110', '自機とカメラの動き', [q - p for p, q in zip(p0, p1)])
else:
    from leynos_watch import emu, mem, w16, s16, D
    e = emu()
    for st, ks in (('st_stage6_play', ['B']), ('st_scene7b', KEYS), ('st_scene4b', KEYS), ('st_auto3_EA56', KEYS), ('st_auto8_EB3A', KEYS)):
        for k in ks:
            e.load(open(D + st + '.bin', 'rb').read()); n = 0; mx = 0
            for f in range(120):
                e.data.memory.assign(0xFFB044, '|u1', 100); e.data.memory.assign(0xFF80A6, '>i2', 1); e.data.memory.assign(0xFFB722, '>i2', 100); e.step(k.split('+') if f >= 10 else []); m = mem(e); x, y = s16(w16(m, 0xB03C)), s16(w16(m, 0xB038))
                im = e.em.get_screen().astype(int); q = im[max(0, y - 30):y + 24, max(0, x - 28):x + 28]; hot = int(((q[..., 0] > 200) & (q[..., 2] < 80)).sum()); n += hot > 60; mx = max(mx, hot)
            print(st, k, '炎の色が 60 px をこえた f', n, '/ 110', '最大', mx, '自機', x, y)
