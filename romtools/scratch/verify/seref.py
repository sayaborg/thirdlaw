"""検証 584：試作の効果音の mp3 と、別の状態で同じ番号を頼んで録った音（頼んだ走らせ方と頼まない走らせ方の差）を比べる部品。似方は 0〜1（帯ごとの強さの時間変化の相関。出だしをそろえ、±80 ms ずらして一番高い所）。"""
import subprocess, numpy as np
HZ = 32000; N = 1024; H = 320; W = np.hanning(N); FR = np.fft.rfftfreq(N, 1 / HZ); ED = np.geomspace(80, 14000, 41); BD = np.digitize(FR, ED)
def spec(x):
    x = np.concatenate([np.zeros(N // 2), x, np.zeros(N)]); o = []
    for i in range(0, len(x) - N, H): p = np.abs(np.fft.rfft(x[i:i + N] * W)); o.append(np.bincount(BD, p, 42)[1:41])
    return np.log1p(np.array(o) / 200)
def onset(x, th=60): q = np.flatnonzero(np.abs(x) > th); return x[max(0, q[0] - 32):] if len(q) else x[:0]
def mp3(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float)
def resamp(x, r): return np.interp(np.arange(0, len(x) / r, 1 / HZ), np.arange(len(x)) / r, x)
def like(ref, x, sec=1.2):
    a, x = onset(ref), onset(x)
    if len(x) < HZ // 50: return 0.0
    A, B = spec(a[:int(sec * HZ)]), spec(x[:int((sec + .2) * HZ)]); m = 0
    for k in range(-8, 9):
        p, q = (A[-k:], B) if k < 0 else (A, B[k:]); n = min(len(p), len(q))
        if n < 4: continue
        p, q = p[:n].ravel(), q[:n].ravel(); p, q = p - p.mean(), q - q.mean(); m = max(m, float((p * q).sum() / (np.linalg.norm(p) * np.linalg.norm(q) + 1e-9)))
    return m
