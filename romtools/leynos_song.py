"""レイノス：曲を番号ごとに、頭から録る（検証 583）。面の始めに曲を鳴らす処理 $11500（面の番号 $FF805A で表 $11520 を引き、$115F4 へ頼む）を、場面の係の置き場 $FF8000 に 1 f だけ入れて走らせる。
曲の番号は、その番号が入っている番地を面の番号で指して選ぶ（面の番号はすぐ戻す）。効果音を減らすため、毎フレーム、物の枠を空にし、自機は無敵で動かさない。
  python3 romtools/leynos_song.py 番号（16 進） 出力.wav [秒]
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu, ROM
from leynos_stages import mem, w16
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); no = int(sys.argv[1], 16); sec = float(sys.argv[3]) if len(sys.argv) > 3 else 180
e = Emu('l'); m = e.data.memory; e.load(open(os.path.join(HERE, '../assets/original/romdata/states/leynos/st_stage3_play.bin'), 'rb').read()); rate = int(e.em.get_audio_rate())
at = open(ROM['l'], 'rb').read().index(no, 0x11520) - 0x11520
def step():
    for s in range(0xB3A0, 0xB710, 0x2C): m.assign(0xFF0000 + s, '>u2', 0)
    m.assign(0xFFB044, '|u1', 16); e.step([]); return e.em.get_audio()
word = lambda a: w16(mem(e), a)
for _ in range(30): step()
stage = word(0x805A); task = word(0x8000) << 16 | word(0x8002); m.assign(0xFF805A, '>u2', at); m.assign(0xFF8000, '>u4', 0x11500); step(); got = word(0x808A)
m.assign(0xFF805A, '>u2', stage); m.assign(0xFF8000, '>u4', task)
if got != no: sys.exit('頼んだ曲 %X と違う曲 %X' % (no, got))
buf = []; n = 0; sc = word(0x8002)
while n < sec * rate:
    a = step(); buf.append(a); n += len(a)
    if word(0x808A) != no or word(0x805A) != stage: sys.exit('録っている間に曲か面が替わった（%.0f 秒）' % (n / rate))
a = np.concatenate(buf).astype(np.int16)
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
print('%X' % no, '係 %04X → %04X' % (sc, word(0x8002)), len(a) / rate, '秒', 'rms', [int(np.sqrt((a[i * rate:(i + 10) * rate].astype(float) ** 2).mean())) for i in range(0, int(sec), 20)])
