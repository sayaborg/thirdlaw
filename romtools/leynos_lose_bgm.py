"""レイノス：失敗した時の曲（曲 4。プログラム $10286。検証 561.1）を録る。失敗の仕事 $1026C を、場面の係の置き場 $FF8000 に直に書く（自機は倒れないので、爆発の音が混じらない）。
  python3 romtools/leynos_lose_bgm.py 状態ファイル 出力.mp3
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
import numpy as np
SEC = 10   # やり直しまでの 210 f より長く
e = Emu('l'); e.load(open(sys.argv[1], 'rb').read())
for _ in range(10): e.step([]); e.em.get_audio()
rate = int(e.em.get_audio_rate()); e.data.memory.assign(0xff8000, '>u4', 0x1026C); a = []
for _ in range(60 * SEC + 2): e.step([]); a.append(np.array(e.em.get_audio()))
a = np.concatenate(a[2:]).astype(np.int16)   # 始めの 2 f は前の曲の残り
with tempfile.NamedTemporaryFile(suffix='.wav') as t:
    with wave.open(t.name, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-af', 'afade=t=out:st=%d:d=1' % (SEC - 1), '-b:a', '128k', sys.argv[2]], check=True)
