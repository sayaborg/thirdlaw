"""レイノス2 の成績の画面（RESULT）の曲を録る（試作 665）。任務 2 の最後の敵が逃げる所（状態 l2_m2_base）から、会話を B で送って任務を終え、成績の画面を開いたままにする。
この曲は本体の音源で鳴る（音楽 CD の音を消したディスクでも同じ大きさで鳴る）ので、そのディスクで録る。自機は耐久 700 を書き続けて守る。
  python3 -W ignore romtools/leynos2_result_song.py 音楽を消したディスク.cue l2_m2_base.st OUT.wav [秒]   → song_loop.py で切れ目を探す"""
import sys, wave
import numpy as np
from saturn_emu import Sat
disc, state, out = sys.argv[1:4]; sec = int(sys.argv[4]) if len(sys.argv) > 4 else 170
e = Sat(disc=disc); e.run(2); e.load(open(state, 'rb').read())
def go(n, keys=()):
    for _ in range(n): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(keys)
go(3000)   # 約 60 秒で、最後の敵が逃げ始める（解析 52）
for _ in range(17): go(5, ['B']); go(85)   # 会話を送る。ここで画面は黒い
e.rec = True; e.aud = []; e.run(60 * sec); a = np.concatenate(e.aud).reshape(-1, 2)
a = a[np.nonzero(np.abs(a).max(1) > 30)[0][0]:]   # 頭の無音を落とす
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(a.tobytes())
print(out, '%.1f 秒' % (len(a) / 44100))
