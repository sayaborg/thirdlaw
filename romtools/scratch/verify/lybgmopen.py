"""検証 583：レイノス 1 面目と 8a の曲を、始めから遊んで録り、l_1・l_8a の中身と比べる。曲の頼み（$FF8088 の番号）が出た時計も出す。 python3 lybgmopen.py 状態 press|none 秒"""
import sys, subprocess; sys.path[:0] = ['romtools', 'romtools/scratch/verify']; av = sys.argv[1:]; sys.argv = ['x']
import numpy as np
import vsongseg as S
from vsongref import chroma, HZ
from leynos_watch import emu, mem, w16, D
def rd(n):
    r = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', 'assets/original/sound/leynos/%s.mp3' % n, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float); return chroma(r)
S.P = {n: S.win(rd(n)) for n in ('l_1', 'l_3', 'l_8a', 'l_2', 'l_8b', 'l_4c')}
e = emu(); st, pr, sec = av[0], av[1] == 'press', int(av[2]); e.load(open(D + st + '.bin', 'rb').read()); rate = int(e.em.get_audio_rate()); buf = []; ev = []; sm = 0; clk = None; H = None
for f in range(sec * 60):
    m = mem(e); c = w16(m, 0x8076); h = '%04X%04X' % (w16(m, 0x8000), w16(m, 0x8002)); halt = c == clk; clk = c
    if m[0x8088] or m[0x8089]: ev.append('f%d 時計%d 音 %02X%02X' % (f, c, m[0x8088], m[0x8089]))
    if h != H and len(ev) < 400: ev.append('f%d 係%s' % (f, h)); H = h
    for s in range(0xB3A0, 0xB710, 0x2C): e.data.memory.assign(0xFF0000 + s, '|u1', 0); e.data.memory.assign(0xFF0000 + s + 1, '|u1', 0)
    e.data.memory.assign(0xFFB044, '|u1', 16); e.step((['START'] if f % 60 < 3 else ['C'] if f % 60 in (30, 31, 32) else []) if pr and halt else []); buf.append(e.em.get_audio())
x = np.concatenate(buf).astype(float).mean(1); x = np.interp(np.arange(0, len(x) / rate, 1 / HZ), np.arange(len(x)) / rate, x); c = chroma(x)
print(st, av[1], '時計', clk, '出来事', ' '.join(ev[:16]))
for i in range(0, len(c) - 100, 100): q = S.like(c[i:i + 100]); print('  %d 秒' % (i // 10), ' '.join('%s:%.2f' % z for z in sorted(q.items(), key=lambda z: -z[1])[:3]), '大きさ', int(np.sqrt((x[i * 1600:(i + 100) * 1600] ** 2).mean())))
