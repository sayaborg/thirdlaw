"""レイノス2 のディスクの曲が、任務の中でディスクの音の何倍で鳴るかを測る（試作 667）。
同じ状態を、ふつうのディスクと、曲の部分を 0 にしたディスク（leynos2_quiet。解析 24）で進め、出た音の差＝曲だけを取り出し、曲のファイルの同じ所と比べる。3 秒ずつ、相関と倍率を出す。
  python3 -W ignore romtools/leynos2_song_vol.py ディスク.cue 音を消したディスク.cue 状態.st 曲.mp3
結果（実）：任務 7（曲 09）と試合 1・2・3 人目（10・11・12）で、どこも 0.82〜0.85 倍（相関 0.95〜0.98）。本体の音源で鳴る曲（m2 など）と効果音は、実機の出した音をそのまま録ってあるので 1 倍"""
import sys, subprocess
import numpy as np
from saturn_emu import Sat
full, quiet, state, song = sys.argv[1:5]; R = 44100
def rec(disc):
    e = Sat(disc=disc); e.run(2); e.load(open(state, 'rb').read()); e.run(60); e.rec = True; e.aud = []; e.run(1500); return np.concatenate(e.aud).astype(float).reshape(-1, 2).mean(1)
s = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', song, '-f', 's16le', '-ac', '1', '-ar', str(R), '-'], capture_output=True).stdout, np.int16).astype(float)
D = rec(full) - rec(quiet)
for k in range(0, len(D) - R * 3, R * 4):
    d = D[k:k + R * 3]
    if np.sqrt((d ** 2).mean()) < 5: print(k // R, '秒：曲なし'); continue
    n = 1 << int(np.ceil(np.log2(len(s) + len(d)))); c = np.fft.irfft(np.fft.rfft(s, n) * np.conj(np.fft.rfft(d, n)), n); i = int(np.argmax(c[:len(s)])); q = s[i:i + len(d)]; e = d[:len(q)]
    print('%d 秒：曲の %.1f 秒、相関 %.2f、%.2f 倍' % (k // R, i / R, (q @ e) / np.sqrt((q @ q) * (e @ e)), (q @ e) / (q @ q)))
