# レイノス：左の限り $F0F8（$39DA2 が「今の画面の横 − 32」を書く）を実機で見る（検証 406 章）。使い方：python3 -W ignore romtools/scratch/verify/lyleftlim.py
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D
import glob, os
e = emu(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
S = lambda st: e.load(open(D + st + '.bin', 'rb').read())
print('状態ごとの左の限り（0 でない物）'); 
for p in sorted(glob.glob(D + '*.bin')):
    e.load(open(p, 'rb').read()); e.step([]); m = mem(e)
    if w16(m, 0xF0F8): print('  ', os.path.basename(p), '左の限り', w16(m, 0xF0F8), '画面', w16(m, 0xF096), w16(m, 0xF098))
for st in ('st_stage2_play', 'st_s7_exit', 'st_scene6b'):
    for on in (0, 1):
        S(st); o = []
        for f in range(900):
            byte(0xB044, 16)
            if f == 300 and on: [put(0xDF00 + 2 * i, v) for i, v in enumerate((0, 3, 0x9DA2, 0xFFFF, 0, 0xF55C))]; put(0xB756, 0xFF); put(0xB758, 0xDF00)
            e.step(['RIGHT'] if f < 300 else ['LEFT']); m = mem(e)
            if f in (299, 310, 500, 700, 899): o.append('f%d 画面 %d 自機の画面の横 %d 限り %d' % (f, w16(m, 0xF096), w16(m, 0xB03C), w16(m, 0xF0F8)))
        print(st, '限りを書く' if on else 'そのまま', '｜'.join(o), flush=True)
