"""ガンハザード：ナヴァル要塞の中（デバッグの面 4-5・4-5B・4-5C）の始めの状態を作る：ghcore.py 面（状態が無ければ作って終わるので、もう一度動かす）
面を読みこむ間に頼まれる曲と、始まりの枠・置き場を出す。状態を /tmp/ghcore_<面>.st、曲ごとの状態を /tmp/ghcore_<面>_<曲>.st に残す"""
import os, sys
from ghdura import posts
from ghplay import Play, cam, u
from gunhazard import WRAM, Game

if __name__ == '__main__':
    stage = sys.argv[1]; at = f'/tmp/ghcore_{stage}.st'
    if not os.path.exists(at):
        g = Game(); e = g.e; step, seen = e.step, set()
        def watch(keys):
            step(keys); w = e.ram()[WRAM]; k = '%02X' % w[0x1F01]
            if w[0x1F00] == 0x10 and w[0x1F01] and k not in seen: seen.add(k); open(f'/tmp/ghcore_{stage}_{k}.st', 'wb').write(e.save()); print('曲', k)
        e.step = watch; g.start(0, stage, marks=0xFF, wait=400); open(at, 'wb').write(e.save()); sys.exit()
    p = Play(at, 'ghcore_' + stage); w = p.w(); print('場面', u(w, 0x1BA9) & 255, '段', u(w, 0x1CE4), '画面', cam(w), '自機', [u(w, 0xE16), u(w, 0xE1A)])
    for a in range(0xE00, 0x1340, 0x40):
        if u(w, a): print(hex(a), '係 %04X 定義 %04X' % (u(w, a), u(w, a + 0x30)), '横', u(w, a + 0x16), '縦', u(w, a + 0x1A), '耐久', u(w, a + 0x24))
    posts(p, stage)
