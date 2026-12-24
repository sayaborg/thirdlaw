"""検証 583：試作の曲 v_scNN.mp3 を 10 秒ごとに区切り、確かに遊んでいる状態から録った見本（下の REFS）のどれに似ているかを並べる。・＝どれにも似ていない（0.75 未満）、_＝無音。 python3 vsongseg.py"""
import sys, subprocess, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from vsongref import chroma, HZ
from emu import Emu
REFS = {'0A': 'st_v2', '09': 'st_sc07_start', '0D': 'st_s5_end', '0E': 'st_sc02_11', '0F': 'st_s3_k40', '10': 'st_sc17_play', '08': 'st_sc14_play', '12': 'st_sc13_play', '0C': 'st_stage2_fly', '9面': 'st_sc09_late', '6面': 'st_s6_late', '7ボ': 'st_sc07_boss', '16面': 'st_sc16_play', '7a': 'st_sc07_play', '10a': 'st_sc10_play2'}
C = '/tmp/vsongseg.npy'
if os.path.exists(C): R = np.load(C, allow_pickle=True).item()
else:
    R = {}; e = Emu('v')
    for k, st in REFS.items():
        e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); rate = int(e.em.get_audio_rate()); buf = []; n = 0
        while n < 135 * rate:
            for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): e.data.memory.assign(0x7E0000 + s, '<u2', 0)
            e.data.memory.assign(0x7E14D4, '|u1', 255); e.step([]); q = e.em.get_audio(); buf.append(q); n += len(q)
        x = np.concatenate(buf).astype(float).mean(1); R[k] = chroma(np.interp(np.arange(0, len(x) / rate, 1 / HZ), np.arange(len(x)) / rate, x))
    np.save(C, R, allow_pickle=True)
W = 100
def win(b): b = b[:len(b) // 1]; k = np.arange(0, len(b) - W); c = np.cumsum(np.vstack([np.zeros(12), b]), 0); mu = (c[k + W] - c[k]) / W; s2 = np.cumsum(np.r_[0, (b * b).sum(1)]); v = s2[k + W] - s2[k] - W * (mu * mu).sum(1); return b, mu, np.sqrt(np.maximum(v, 1e-9))
P = {k: win(b) for k, b in R.items()}
def like(a):
    a0 = a - a.mean(0); na = np.linalg.norm(a0); o = {}
    for k, (b, mu, sd) in P.items():
        s = np.zeros(len(sd))
        for j in range(12): s += np.correlate(b[:, j], a0[:, j], 'valid')[:len(sd)]
        o[k] = float((s / (na * sd + 1e-9)).max())
    return o
if __name__ == '__main__':
    print('見本どうし'); 
    for k in R:
        o = like(R[k][300:300 + W]); print('  %-4s %-14s' % (k, REFS[k]), ' '.join('%s:%.2f' % (j, v) for j, v in sorted(o.items(), key=lambda q: -q[1])[:5]))
    for n in range(18):
        r = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', 'assets/original/sound/valken/v_sc%02d.mp3' % n, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float); c = chroma(r); o = []
        for i in range(0, 171, 10):
            if np.sqrt((r[i * HZ:(i + 10) * HZ] ** 2).mean()) < 30: o.append('_'); continue
            a = c[i * 10:i * 10 + W]
            if len(a) < W: break
            q = like(a); k = max(q, key=q.get); o.append(k if q[k] >= .75 else '・')
        print('v_sc%02d' % n, ' '.join(o), flush=True)
