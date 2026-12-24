"""検証 583：音の「音の高さ 12 個の強さ」の並び chroma（vsongseg.py ほかが使う）。直に動かすと、曲の番号を行列に直に頼んで録ろうとするが、曲の中身は場面の読みこみで先に置かれるので、無音になる（使えない）。"""
import sys, subprocess, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from emu import Emu
HZ = 16000; HOP = 1600; N = 4096; w = np.hanning(N); kf = np.fft.rfftfreq(N, 1 / HZ); ok = (kf > 80) & (kf < 4000); cl = np.round(12 * np.log2(kf[ok] / 440)).astype(int) % 12
def chroma(x):
    o = []
    for i in range(0, len(x) - N, HOP): p = np.abs(np.fft.rfft(x[i:i + N] * w))[ok]; v = np.bincount(cl, p, 12); o.append(v / (np.linalg.norm(v) + 1e-6))
    return np.array(o)
def best(a, b):
    if len(b) < len(a): return 0
    a = a - a.mean(0); m = 0
    for i in range(0, len(b) - len(a) + 1): q = b[i:i + len(a)]; q = q - q.mean(0); m = max(m, float((a * q).sum() / (np.linalg.norm(a) * np.linalg.norm(q) + 1e-9)))
    return m
if __name__ == '__main__':
    e = Emu('v'); st = open('assets/original/romdata/states/st_v2.bin', 'rb').read(); REF = {}
    def clear():
        for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): e.data.memory.assign(0x7E0000 + s, '<u2', 0)
        e.data.memory.assign(0x7E14D4, '|u1', 255)
    def ask(v): m = bytes(e.ram()[0x7E0000]); p = (m[0x12B] | m[0x12C] << 8) + 1; p = 0x12F if p >= 0x13F else p; e.data.memory.assign(0x7E0000 + p, '|u1', v); e.data.memory.assign(0x7E012B, '<u2', p)   # 書く位置は番地そのもの。1 進めてから書く（$85:F80F〜）
    for n in range(1, 0x16):
        e.load(st); [(clear(), e.step([]), e.em.get_audio()) for _ in range(10)]; ask(0x80); [(clear(), e.step([]), e.em.get_audio()) for _ in range(20)]; ask(0x80 + n); [(clear(), e.step([]), e.em.get_audio()) for _ in range(20)]
        rate = int(e.em.get_audio_rate()); buf = []; k = 0
        while k < 150 * rate: clear(); e.step([]); q = e.em.get_audio(); buf.append(q); k += len(q)
        x = np.concatenate(buf).astype(float).mean(1); r = [int(np.sqrt((x[i * rate:(i + 10) * rate] ** 2).mean())) for i in range(0, 150, 30)]; x = np.interp(np.arange(0, len(x) / rate, 1 / HZ), np.arange(len(x)) / rate, x); REF[n] = chroma(x); print('曲 %02X 大きさ（30 秒ごと）' % n, r, flush=True)
    np.save('/tmp/vsongref.npy', REF, allow_pickle=True)
