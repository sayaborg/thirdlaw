"""ヴァルケン：曲を番号ごとに、頭から録る（検証 583）。曲の中身は場面の読みこみで音の側に置かれるので、その曲を使う場面の状態から録る（表 FROM）。
いったん曲を止め（頼み $80）、曲の番号を頼み直す（頼み $80＋番号。行列 $7E:012F〜$013E、書いた位置 $012B。＋$10 の組の欄は、いま入っている音の中身を使う $FE。$85:FA9D）。効果音を減らすため、毎フレーム、敵と弾の枠を空にし、自機は無敵で動かさない。
説明の画面の状態は、START で送ってから録る（説明の画面の曲 $09 だけは、送らずにその画面のまま録る）。録っている間に会話で時計が止まっても、曲は鳴り続ける。場面が替わったら失敗で終わる。
  python3 romtools/valken_song.py 番号（16 進） 出力.wav [秒]
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
import numpy as np
FROM = {0x08: 'st_sc14_play', 0x09: 'st_sc09_idle', 0x0A: 'st_v2', 0x0C: 'st_sc09_idle', 0x0D: 'st_s5_play', 0x0E: 'st_sc02_7', 0x0F: 'st_s3_k40', 0x10: 'st_sc17_play', 0x12: 'st_sc12_play'}   # 曲 → それを使う場面の状態
HERE = os.path.dirname(os.path.abspath(__file__)); no = int(sys.argv[1], 16); sec = float(sys.argv[3]) if len(sys.argv) > 3 else 180
e = Emu('v'); m = e.data.memory; e.load(open(os.path.join(HERE, '../assets/original/romdata/states', FROM[no] + '.bin'), 'rb').read()); rate = int(e.em.get_audio_rate())
ram = lambda: bytes(e.ram()[0x7E0000]); at = lambda r: (r[0x19D0], r[0x19C2] | r[0x19C3] << 8, r[0x1B7A])   # 場面・時計・会話の印
def step(keys=[]):
    for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): m.assign(0x7E0000 + s, '<u2', 0)
    m.assign(0x7E14D4, '|u1', 255); e.step(keys); return e.em.get_audio()
def ask(v):
    r = ram(); p = (r[0x12B] | r[0x12C] << 8) + 1; p = 0x12F if p >= 0x13F else p; m.assign(0x7E0000 + p, '|u1', v); m.assign(0x7E0010 + p, '|u1', 0xFE); m.assign(0x7E012B, '<u2', p)
ck, still = -1, 0
def tick(send=False):   # 1 f 進める。send：説明や会話で 20 f 止まっていたら START で送る
    global ck, still
    a = step(['START'] if send and still > 20 and still % 60 < 4 else []); _, c, talk = at(ram()); still = still + 1 if c == ck or talk else 0; ck = c; return a
run = 0
for f in range(6000):   # 時計が 120 f 続けて進むまで待つ
    tick(True); run = 0 if still else run + 1
    if run >= 120 or no == 0x09: break
else: sys.exit('場面が始まらない')
ask(0x80); [tick() for _ in range(30)]; ask(0x80 + no); tick(); sc0 = at(ram())[0]; buf = []; n = halt = 0
while n < sec * rate:
    a = tick(); buf.append(a); n += len(a); sc = at(ram())[0]; halt = max(halt, still)
    if sc != sc0: sys.exit('録っている間に場面が替わった（%.0f 秒、場面 %d → %d）' % (n / rate, sc0, sc))
a = np.concatenate(buf).astype(np.int16)
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
print('%02X' % no, '場面', sc0, len(a) / rate, '秒', '止まった長さ', halt, 'f rms', [int(np.sqrt((a[i * rate:(i + 10) * rate].astype(float) ** 2).mean())) for i in range(0, int(sec), 20)])
