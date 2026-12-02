"""レイノス2：本体の音源で鳴る任務の曲（任務 2・4・5・6）を録る（解析 28）。CD の音を消したディスクの写し（leynos2_quiet）を使い、
毎フレーム、物体 81〜112（敵と弾）の記録の頭 8 バイトを 0 にして、敵の音を出させない。自機は無敵、何も押さない。
  python3 romtools/leynos2_bgm.py 状態ファイル 出力.wav [秒]
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
import numpy as np
e = Sat(disc='/home/claude/rom/leynos2_quiet/Assault Suit Leynos 2 (Japan).cue'); e.run(2)
e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); sec = float(sys.argv[3]) if len(sys.argv) > 3 else 180
def L(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def clear():
    for n in range(81, 113):
        a = 0x06018824 + n * 120
        if L(a) or L(a + 4):
            for k in range(8): e.poke8(a + k, 0)
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
for i in range(30): clear(); e.step([])
e.rec = True; e.aud = []; n = 0
while sum(len(x) for x in e.aud) // 2 < sec * 44100: clear(); e.step([])
a = np.concatenate(e.aud).reshape(-1, 2)
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(a.tobytes())
print(sys.argv[2], len(a) / 44100, '秒', 'rms', int(np.sqrt((a.astype(float) ** 2).mean())))
