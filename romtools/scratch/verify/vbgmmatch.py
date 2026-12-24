"""検証 583：試作の曲（assets/original/sound/valken/v_scNN.mp3）が、その場面の曲かを確かめる。確かに遊んでいる状態から S 秒録り、音の高さの並び（12 音の強さ、1/10 秒ごと）を、18 の曲の全部の位置と比べて、いちばん似た曲を出す。
 python3 vbgmmatch.py 状態=場面 [状態=場面 …]"""
import sys, os, subprocess, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools']
import numpy as np
from emu import Emu
S = 40; HZ = 16000; HOP = 1600; N = 4096
def chroma(x):
    w = np.hanning(N); k = np.fft.rfftfreq(N, 1 / HZ); ok = (k > 80) & (k < 4000); c = np.round(12 * np.log2(k[ok] / 440)).astype(int) % 12; o = []
    for i in range(0, len(x) - N, HOP):
        p = np.abs(np.fft.rfft(x[i:i + N] * w))[ok]; v = np.bincount(c, p, 12); o.append(v / (np.linalg.norm(v) + 1e-6))
    o = np.array(o); return o - o.mean(0)
D = 'assets/original/sound/valken/'; REF = {}
for n in range(18):
    p = D + 'v_sc%02d.mp3' % n; r = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout; REF[n] = chroma(np.frombuffer(r, np.int16).astype(float))
def best(a, b):
    m = 0
    for i in range(0, len(b) - len(a) + 1): q = b[i:i + len(a)]; m = max(m, float((a * q).sum() / (np.linalg.norm(a) * np.linalg.norm(q) + 1e-9)))
    return m
e = Emu('v')
def clear():
    for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): e.data.memory.assign(0x7E0000 + s, '<u2', 0)
    e.data.memory.assign(0x7E14D4, '<u2', 255)
for a in sys.argv[1:]:
    st, sc = a.split('='); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); rate = int(e.em.get_audio_rate()); buf = []; n = 0
    for f in range(30): clear(); e.step([]); e.em.get_audio()
    s0 = bytes(e.ram()[0x7E0000])[0x19D0]
    while n < S * rate: clear(); e.step([]); q = e.em.get_audio(); buf.append(q); n += len(q)
    x = np.concatenate(buf).astype(float).mean(1); x = np.interp(np.arange(0, len(x) / rate, 1 / HZ), np.arange(len(x)) / rate, x); c = chroma(x); r = sorted(((round(best(c, REF[k]), 2), k) for k in REF), reverse=True)
    print('%-16s 場面 %d→%d の音  いちばん似た曲' % (st, s0, bytes(e.ram()[0x7E0000])[0x19D0]), ' '.join('v_sc%02d:%.2f' % (k, v) for v, k in r[:5]), ' 今の曲 v_sc%s:%.2f' % (sc.zfill(2), dict((k, v) for v, k in r)[int(sc)]), 'rms', int(np.sqrt((x ** 2).mean())), flush=True)
