"""ヴァルケン：場面の音楽を録る（エミュレータの音の出力）。効果音を減らすため、毎フレーム、敵と弾の枠を空にし、自機は無敵で動かさない。
  python3 romtools/valken_bgm.py 状態ファイル 出力.wav [秒]
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
import numpy as np
st, out = sys.argv[1], sys.argv[2]; sec = float(sys.argv[3]) if len(sys.argv) > 3 else 150
e = Emu('v'); e.load(open(st, 'rb').read())
def clear():
    m = e.data.memory
    for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)):
        m.assign(0x7E0000 + s, '|u1', 0); m.assign(0x7E0000 + s + 1, '|u1', 0)
    m.assign(0x7E14D4, '|u1', 255)
for i in range(30): clear(); e.step([]); e.em.get_audio()
buf = []; n = 0; rate = int(e.em.get_audio_rate())
while n < sec * rate:
    clear(); e.step([]); a = e.em.get_audio(); buf.append(a); n += len(a)
a = np.concatenate(buf).astype(np.int16)
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
print(out, len(a) / rate, '秒', 'rms', int(np.sqrt((a.astype(float) ** 2).mean())))
