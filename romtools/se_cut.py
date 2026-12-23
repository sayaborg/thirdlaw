"""録った効果音（valken_se.py・leynos_se.py・leynos2_se.py の wav）を、鳴り始めから消えて 0.1 秒までに切り、1 チャンネルの MP3 にする。
  python3 romtools/se_cut.py 出力フォルダ 名前=wav …
  名前の頭が ~ の音は鳴り続ける音（止めるまで繰り返す）：強さが一定になった所から LOOP 秒を切り、終わりを始めへなめらかにつなぐ。
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, wave, subprocess
import numpy as np
LOOP, FADE = 1.0, 0.05
for arg in sys.argv[2:]:
    name, src = arg.split('='); w = wave.open(src); r = w.getframerate(); a = np.frombuffer(w.readframes(1 << 30), '<i2').reshape(-1, 2).astype(float).mean(1)
    if name[0] == '~':
        name = name[1:]; n, f = int(LOOP * r), int(FADE * r); s = a[r // 2:r // 2 + n + f]; k = np.linspace(0, 1, f); a = s[:n].copy(); a[:f] = s[:f] * k ** .5 + s[n:n + f] * (1 - k) ** .5; a = np.concatenate([a, a[:int(0.3 * r)]])   # くり返す所（画面の HUM_LOOP）を 0.1〜1.1 秒に取れるよう、頭の 0.3 秒を後ろに足す
    else:
        on = np.flatnonzero(np.abs(a) > 60)
        if on[-1] > len(a) - r // 100: a[-r // 2:] *= np.linspace(1, 0, r // 2)   # 録り終わりまで鳴っている音は、終わりの 0.5 秒で消していく
        a = a[max(0, on[0] - 32):on[-1] + r // 10]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(r), '-ac', '1', '-i', '-', '-b:a', '64k', '%s/%s.mp3' % (sys.argv[1], name)], input=a.astype('<i2').tobytes(), check=True); print(name, round(len(a) / r, 2), '秒')
