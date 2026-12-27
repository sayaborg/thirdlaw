"""ガンハザード：曲を、面を進めて曲が替わる所から録る。会話の頁を送らずに待つと時計が止まり、曲だけが鳴る（会話の文字が出る音は、くり返しの 2 回目で録り直される）。
  python3 romtools/gunhazard_song.py 曲 出力.wav [秒]   曲は表 FROM の名前
そのあと romtools/song_loop.py で、頭からくり返し 1 回分の mp3 にする。
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, wave
import numpy as np
from gunhazard import Game
from gunhazard_map import ROUTE, guard
FROM = {'1B': ('1-1', 0), '26': ('1-1', 3000)}   # 曲（原作の番号）→ 面と、曲の始まる前まで進めるフレーム（道は gunhazard_map.py の ROUTE）


def main(name, out, sec='300'):
    stage, at = FROM[name]
    g = Game(); g.start(0, stage, **({} if at else {'wait': 1})); e, full = g.e, [0]
    for f, keys in zip(range(at), (k for _, n, k, _ in ROUTE[stage] for k in [(k, i) for i in range(n)])):
        e.step(keys[0](keys[1])); guard(e, full)
    rate, buf, n = int(e.em.get_audio_rate()), [], 0
    while n < float(sec) * rate:
        e.step([]); buf.append(e.em.get_audio().copy()); n += len(buf[-1])
    a = np.concatenate(buf).astype(np.int16); a = a[np.nonzero(np.abs(a).max(1) > 8)[0][0]:]
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
    print(name, len(a) / rate, '秒、10 秒ごとの大きさ', [int(np.sqrt((a[i:i + rate * 10].astype(float) ** 2).mean())) for i in range(0, len(a), rate * 10)])


if __name__ == '__main__':
    main(*sys.argv[1:])
