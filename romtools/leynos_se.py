"""レイノス：効果音を一つずつ録る（レイノス解析 26）。START で一時停止すると音楽が止まる（音の口へ命令 2）。一時停止の間も、
4 フレームごとの送り出し（$114DE）は $FF8088 の語を見て効果音を送るので、そこへ 番号＋1 を書いて 2.5 秒録る。
  python3 romtools/leynos_se.py 状態ファイル 出力フォルダ
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
import numpy as np
e = Emu('l'); m = e.data.memory; out = sys.argv[2]
e.load(open(sys.argv[1], 'rb').read()); e.run(3, ['START']); e.run(60)
base = e.save(); rate = int(e.em.get_audio_rate())
for n in range(0x30):
    e.load(base)
    for i in range(10): e.step(); e.em.get_audio()
    m.assign(0xff8088, '|u1', 0); m.assign(0xff8089, '|u1', n + 1)
    a = []
    for i in range(150): e.step(); a.append(e.em.get_audio())
    a = np.concatenate(a).astype(np.int16)
    with wave.open(f'{out}/se{n:02x}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
