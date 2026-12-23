"""ヴァルケン・レイノス：場面の音楽を録る（エミュレータの音の出力）。効果音を減らすため、毎フレーム、敵と弾の枠を空にし、自機は無敵で動かさない。
  python3 romtools/valken_bgm.py 状態ファイル 出力.wav [秒] [v|l] [処理]（処理：レイノスだけ。戦いの途中で曲を替える処理の番地（16 進）。物の枠 1 つに 1 f だけ入れて、曲を替えさせてから録る。2 回目の一騎打ちは 5240（曲 5。検証 401.4）。l はレイノス。物の枠 $B3A0〜$B710 を空にし、耐久力 $B044 を 16 に保つ）
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
import numpy as np
st, out = sys.argv[1], sys.argv[2]; sec = float(sys.argv[3]) if len(sys.argv) > 3 else 150; which = sys.argv[4] if len(sys.argv) > 4 else 'v'
e = Emu(which); e.load(open(st, 'rb').read())
def clear():
    m = e.data.memory
    if which == 'l':
        for s in range(0xB3A0, 0xB710, 0x2C): m.assign(0xFF0000 + s, '|u1', 0); m.assign(0xFF0000 + s + 1, '|u1', 0)
        m.assign(0xFF0000 + 0xB044, '|u1', 16); return
    for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)):
        m.assign(0x7E0000 + s, '|u1', 0); m.assign(0x7E0000 + s + 1, '|u1', 0)
    m.assign(0x7E14D4, '|u1', 255)
for i in range(30): clear(); e.step([]); e.em.get_audio()
if len(sys.argv) > 5:
    p = int(sys.argv[5], 16)
    for o, v in ((0, p >> 8), (1, p & 255), (0xC, 0), (0xD, 100)): e.data.memory.assign(0xFFB3A0 + o, '|u1', v)
    e.step([]); e.em.get_audio()
buf = []; n = 0; rate = int(e.em.get_audio_rate())
while n < sec * rate:
    clear(); e.step([]); a = e.em.get_audio(); buf.append(a); n += len(a)
a = np.concatenate(buf).astype(np.int16)
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
print(out, len(a) / rate, '秒', 'rms', int(np.sqrt((a.astype(float) ** 2).mean())))
