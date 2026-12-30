"""録った曲（300 秒。valken_song.py・leynos_song.py）から、くり返しの切れ目を探して、頭からくり返し 1 回分までの mp3 にする（検証 583。前のやり方は解析 60）。
1. いくつもの所の 8 秒を切り出し、同じ形が次に出る所を相関で探す。その隔たりのどれもが整数倍になる長さ L を、多数決で選ぶ。
2. 音の高さの並び（0.25 秒ごとに 12 個の強さ）が、L だけ後ろとどこでも合うかを見る。合わなければ 2L、3L… と延ばす。合い始める所が、くり返しの始め。
3. つなぎ目は、始めの所から 12 秒の中で波の形がいちばん合う所にし、20 ms で混ぜてつなぐ。
  python3 romtools/song_loop.py 入力.wav [出力.mp3 名前]   名前を書くと assets/original/sound/loops.json の行も書く
  python3 romtools/song_loop.py 入力.wav 出力.mp3 名前 5   元の長さの 5 倍から試す。拍だけがくり返す曲（ガンハザードの曲 3D）で、1 倍が合って見える時に使う
  python3 romtools/song_loop.py 入力.wav 出力.mp3 名前 once   くり返さずに終わる曲（レイノスの曲 3・4）：音が消えるまでを切り出し、loops.json には 0 と書く
  python3 romtools/song_loop.py 入力.wav 出力.mp3 名前 noise   くり返しの無い、むらの無い雑音（ガンハザードの曲 2E の雨）：20 秒を切り出し、つなぎ目を 1 秒かけて混ぜる"""
import sys, os, wave, json, subprocess, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); LP = os.path.join(HERE, '../assets/original/sound/loops.json')
w = wave.open(sys.argv[1]); r = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(float); q = len(a) // 4 * 4
def put(b, row):   # mp3 と loops.json の行を書く
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as v: v.setnchannels(2); v.setsampwidth(2); v.setframerate(r); v.writeframes(b.astype(np.int16).tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-b:a', '64k', sys.argv[2]], check=True)
    J = json.load(open(LP)); J[sys.argv[3]] = row; json.dump(dict(sorted(J.items())), open(LP, 'w'), indent=1); print('→', sys.argv[2], row)
if sys.argv[4:] == ['once']: put(a[:np.nonzero(np.abs(a).max(1) > 8)[0][-1] + 1], 0); sys.exit()
if sys.argv[4:] == ['noise']:
    i, j, n = 2 * r, 22 * r, r; g = np.linspace(0, np.pi / 2, n)[:, None]; b = a[:j + r].copy(); b[j - n:j] = a[j - n:j] * np.cos(g) + a[i - n:i] * np.sin(g); b[j:] = a[i:i + r]   # 続きの無い音どうしなので、大きさの 2 乗の和が変わらない割合で混ぜる
    put(b, [i / r, j / r]); sys.exit()
d = a[:q].mean(1).reshape(-1, 4).mean(1); R = r / 4; dur = len(d) / R   # d：4 点の平均で約 1/4 に間引いた音
def corr(seg, x):   # seg を x の上でずらした時の相関
    L = len(seg); s = seg - seg.mean(); N = 1 << (len(x) + L).bit_length(); c = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(s[::-1], N), N)[L - 1:len(x)]
    z = np.cumsum(np.r_[0, x ** 2]); m = np.cumsum(np.r_[0, x]); return c / np.sqrt(np.maximum((z[L:] - z[:-L]) - (m[L:] - m[:-L]) ** 2 / L, 1e-9)) / (np.linalg.norm(s) + 1e-9)
part = lambda t, n: d[int(t * R):int(t * R) + int(n * R)]
lags = []
for t in range(10, 125, 8): c = corr(part(t, 8), d[int((t + 20) * R):]); lags.append(int(np.argmax(c)) / R + 20)
fits = lambda L: sum(abs(g - round(g / L) * L) < 0.02 + 3e-4 * g for g in lags); bases = sorted((g / k for g in lags for k in range(1, 13) if g / k >= 20), key=lambda L: (fits(L), L), reverse=True)   # 合う数の多い順。前の長さで切れ目が見つからなければ次を試す（短い節をくり返す曲は、節の隔たりの方が多く出る）
H = int(R / 4); W = int(R / 2); f = np.fft.rfftfreq(W, 1 / R); ok = (f > 80) & (f < R / 2); cl = np.round(12 * np.log2(f[ok] / 440)).astype(int) % 12; hw = np.hanning(W)
def pitch(x): return np.array([np.bincount(cl, np.abs(np.fft.rfft(x[i:i + W] * hw))[ok], 12) for i in range(0, len(x) - W, H)])
def like(L):   # 1 秒ごとに、続く 4 秒の音の高さの並びが、L だけ後ろとどれだけ似るか
    B = pitch(d[int(round(L * R)):]); A = pitch(d)[:len(B)]; A, B = A - A.mean(0), B - B.mean(0); o = []
    for i in range(0, len(B) - 16, 4): p, z = A[i:i + 16].ravel(), B[i:i + 16].ravel(); o.append(float(p @ z / (np.linalg.norm(p) * np.linalg.norm(z) + 1e-9)))
    return np.array(o)
least = int(sys.argv[4]) if len(sys.argv) > 4 else 1
for base, k in ((b, k) for b in bases for k in range(least, max(9, least + 1)) if b * k + 24 < dur):
    L = base * k; o = like(L); usual = float(np.percentile(o[len(o) // 2:], 10)); bad = np.nonzero(o[:60] < 0.75 * usual)[0]   # usual：後ろ半分の、9 割の所がこれより似る値。くり返しの始めは、頭の 60 秒の中で探す
    s = float(bad[-1] + 5 if len(bad) else 0)   # 合わない最後の所の後ろから
    if usual > 0.5 and s + L + 14 < dur: break
else: sys.exit('%s 切れ目が分からない（L %.3f、合う数 %d/%d）' % (sys.argv[1], base, fits(base), len(lags)))
best = (-1,)
for t in np.arange(s + 0.5, s + 12, 0.25):
    e = part(t - 0.1, 0.2); x = d[int((t - 0.1 + L - 0.06) * R):int((t + 0.1 + L + 0.06) * R)]; c = corr(e, x); j = int(np.argmax(c)); best = max(best, (float(c[j]), t, j / R - 0.06))
s0, end = best[1], best[1] + L + best[2]
print(os.path.basename(sys.argv[1]), '元の長さ %.3f（合う数 %d/%d）× %d' % (base, fits(base), len(lags), k), 'くり返し %.3f〜%.3f 秒' % (s0, end), '音の高さの似方 %.2f〜%.2f' % (o[int(s):].min(), o[int(s):].max()), 'つなぎ目の波の相関 %.2f' % best[0])
if len(sys.argv) > 3:
    i, j, n = int(s0 * r), int(end * r), int(0.02 * r); g = np.linspace(0, 1, n)[:, None]; b = a[:j + r].copy(); b[j - n:j] = a[j - n:j] * (1 - g) + a[i - n:i] * g; b[j:] = a[i:i + len(b) - j]   # 終わりの後ろにも始めの続きを置く（mp3 の区切りのため）
    put(b, [round(i / r, 4), round(j / r, 4)])
