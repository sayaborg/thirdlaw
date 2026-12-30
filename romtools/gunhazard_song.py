"""ガンハザード：曲を、面を進めて曲が替わる所から録る。会話の頁を送らずに待つと時計が止まり、曲だけが鳴る（会話の文字が出る音は、くり返しの 2 回目で録り直される）。
  python3 romtools/gunhazard_song.py 曲 出力.wav [秒]   曲は表 FROM の名前
そのあと romtools/song_loop.py で、頭からくり返し 1 回分の mp3 にする。
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, wave
import numpy as np
from gunhazard import WRAM, Game
from gunhazard_map import ROUTE, guard
FROM = {'2D': '/tmp/ghres_song2D.st', '12': '/tmp/ghres_song12.st', '02': '/tmp/gh112_song02.st', '3F': '/tmp/ghcA_song3F.st', '39': '/tmp/ghsen3_song39.st', '41': '/tmp/ghsen3_song41.st', '1A': '/tmp/ghbri_song1A.st', '21': '/tmp/gheng_song21.st', '2B': '/tmp/ghbah6C_song2B.st', '28': '/tmp/ghrally_song28.st', '16': '/tmp/ghchase_song16.st', '49': '/tmp/ghchase_song49.st', '24': '/tmp/ghmid_24.st', '0D': '/tmp/ghgale_0D.st', '27': '/tmp/ghplant_27.st', '40': '/tmp/ghvault_40.st', '11': '/tmp/ghcave_11.st', '3D': '/tmp/ghcrash_song3D.st', '1F': '/tmp/ghcommand_in_0.st', '46': '/tmp/ghcommand_in_song46.st', '0A': '/tmp/ghpal_still.st', '19': '/tmp/ghhome_19.st', **{q: f'/tmp/ghcruise_{q}.st' for q in ('17', '22', '23')}, **{q: f'/tmp/ghgale_{q}.st' for q in ('03', '3C', '44')}, '20': '/tmp/ghfoot_20.st', '1B': '1-1', '26': '1-1', '06': '1-2', '14': '1-2', '09': '1-3', '25': '/tmp/ghfoot_25.st', '0B': '/tmp/ghfoot_0B.st', **{q: f'/tmp/ghsankt_{q}.st' for q in ('1E', '2C', '4B')}, '0E': '/tmp/ghelene_0E.st', '3B': '/tmp/ghradar_3B.st', '48': '/tmp/ghradar_48.st', '18': '/tmp/ghcamp_18.st', '01': '/tmp/ghmine_01.st', '43': '/tmp/ghmine_43.st', '10': '/tmp/ghcity_10.st', '2A': '/tmp/ghcity_2A.st', '2E': '/tmp/ghalp_2E.st', '15': '/tmp/ghhorn_15.st', **{q: f'/tmp/ghvent_{q}.st' for q in ('3A', '4A')}}   # 曲（原作の番号）→ それが鳴る面（道は gunhazard_map.py の ROUTE）か、頼まれた時の状態のファイル（romtools/scratch/verify/ghfoot.py が残す）
ASK = 0x1F00   # 音の係への頼み：命令（$10 曲）と番号


def main(name, out, sec='300'):
    stage = FROM[name]; made = stage.endswith('.st'); g = Game(); g.start(0, '1-1' if made else stage, wait=1); e, full = g.e, [0]
    if made: e.load(open(stage, 'rb').read())
    for keys in () if made else (k(i) for _, n, k, _ in ROUTE[stage] for i in range(n)):   # この曲が頼まれる所まで進む
        e.step(keys); guard(e, full); w = e.ram()[WRAM]
        if w[ASK] == 0x10 and w[ASK + 1] == int(name, 16): break
    else:
        if not made: sys.exit('曲 ' + name + ' は、道の終わりまで頼まれなかった')
    rate, buf, n = int(e.em.get_audio_rate()), [], 0
    while n < float(sec) * rate:
        e.step([]); buf.append(e.em.get_audio().copy()); n += len(buf[-1])
    a = np.concatenate(buf).astype(np.int16); a = a[np.nonzero(np.abs(a).max(1) > 8)[0][0]:]
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.tobytes())
    print(name, len(a) / rate, '秒、10 秒ごとの大きさ', [int(np.sqrt((a[i:i + rate * 10].astype(float) ** 2).mean())) for i in range(0, len(a), rate * 10)])


if __name__ == '__main__':
    main(*sys.argv[1:])
