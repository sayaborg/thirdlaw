"""検証 583：レイノス2 の曲 l2_*.mp3 を 15 秒ごとに区切り、ディスクの曲（トラック 2〜14）のどれに似ているかを並べる。 python3 l2bgmseg.py"""
import sys, glob, os, subprocess, re; sys.path[:0] = ['romtools', 'romtools/scratch/verify']; sys.argv = ['x']
import numpy as np
import vsongseg as S
from vsongref import chroma, HZ
def rd(p, *raw): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', *raw, '-i', p, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float)
T = {}
for p in sorted(glob.glob('/home/claude/rom/leynos2/*Track*.bin')):
    n = int(re.search(r'Track (\d+)', p)[1])
    if n > 1:
        r = rd(p, '-f', 's16le', '-ar', '44100', '-ac', '2'); c = chroma(r); print('曲 %d：%d 秒' % (n, len(r) // HZ))
        if len(c) > 130: T['%d' % n] = c
S.P = {k: S.win(b) for k, b in T.items()}
for p in sorted(glob.glob('assets/original/sound/leynos2/l2_[mt]*.mp3')):
    r = rd(p); c = chroma(r); o = []
    for i in range(0, len(c) - 100, 150):
        if np.sqrt((r[i * HZ // 10:(i + 100) * HZ // 10] ** 2).mean()) < 30: o.append('_'); continue
        q = S.like(c[i:i + 100]); b = max(q, key=q.get); o.append(b + ('' if q[b] >= .75 else '(%.2f)' % q[b]))
    print(os.path.basename(p)[:-4], len(r) // HZ, '秒', ' '.join(o), flush=True)
