"""検証 583：レイノスの曲 l_*.mp3 を 10 秒ごとに区切り、確かに遊んでいる状態（録った時とは別の状態）から録った見本のどれに似ているかを並べる。 python3 lybgmseg.py"""
import sys, subprocess, os, glob; sys.path[:0] = ['romtools', 'romtools/scratch/verify']; av = sys.argv; sys.argv = ['x']
import numpy as np
import vsongseg as S
from vsongref import chroma, HZ
from emu import Emu
REFS = {'1': 'st_ship_9800', '2': 'st_auto2_EA4A', '3': 'st_auto3_EA56', '4a': 'st_auto4_EA92', '4b': 'st_auto4_EAB2', '4c': 'st_scene4c', '5': 'st_auto5_EACE', '6a': 'st_auto6_EADA', '6b': 'st_scene6b', '6c': 'st_scene6c', '7a': 'st_auto7_EAFE', '7b': 'st_scene7b', '8a': 'st_auto8_EB1A', '8b': 'st_auto8_EB2A', '8c': 'st_auto8_EB3A'}
e = Emu('l'); R = {}
for k, st in REFS.items():
    e.load(open('assets/original/romdata/states/leynos/%s.bin' % st, 'rb').read()); rate = int(e.em.get_audio_rate()); buf = []; n = 0
    while n < 110 * rate:
        for s in range(0xB3A0, 0xB710, 0x2C): e.data.memory.assign(0xFF0000 + s, '|u1', 0); e.data.memory.assign(0xFF0000 + s + 1, '|u1', 0)
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step([]); q = e.em.get_audio(); buf.append(q); n += len(q)
    x = np.concatenate(buf).astype(float).mean(1); R[k] = chroma(np.interp(np.arange(0, len(x) / rate, 1 / HZ), np.arange(len(x)) / rate, x))
S.P = {k: S.win(b) for k, b in R.items()}
for k in R: o = S.like(R[k][300:400]); print('見本', k, ' '.join('%s:%.2f' % q for q in sorted(o.items(), key=lambda q: -q[1])[:4]))
for p in sorted(glob.glob('assets/original/sound/leynos/l_*.mp3')):
    r = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float); c = chroma(r); o = []; v = []
    for i in range(0, len(r) // HZ - 10, 15):
        if np.sqrt((r[i * HZ:(i + 10) * HZ] ** 2).mean()) < 30: o.append('_'); continue
        a = c[i * 10:i * 10 + 100]
        if len(a) < 100: break
        q = S.like(a); b = max(q, key=q.get); o.append('%s%s' % (b, '' if q[b] >= .75 else '(%.2f)' % q[b]))
    print(os.path.basename(p)[:-4].ljust(6), int(np.sqrt((r ** 2).mean())), ' '.join(o), flush=True)
