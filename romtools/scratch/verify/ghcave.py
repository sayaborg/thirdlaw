"""ガンハザード：洞窟（デバッグの面 6-6B、面 73 の場面 1）
  ghcave.py        暗視装置を持って入った時 /tmp/ghcave_in.st と、曲が頼まれた時 /tmp/ghcave_曲.st を残す
  ghcave.py deep   始めの会話を送り（/tmp/ghcave_go.st）、奥へ運び、段ごとの状態 /tmp/ghcave_段.st と会話の頁 /tmp/ghcave_talk.npy を残す
  ghcave.py sea    底の水（3 枚目の背景）のコマの並びと、水面の縦
暗視装置の印（主記憶 $7E7614 の bit。表は $80:80B6 の 6 番目）が無いと、「見えない」会話で終わる訪問になる。訪問を選ぶ係は $C7:6187 から"""
import sys
import numpy as np
from ghden import carry
from ghplay import SUIT, Play, cam, two, u
from gunhazard import STAGES, WRAM, Game
import gunhazard_script as S
NIGHT, GENOS, DEEP = 0x80B6 + 5, 0xC202, (1690, 2130)


def songs(w, e, had):
    if w[0x1F00] == 0x10 and w[0x1F01] and w[0x1F01] not in had: had.append(w[0x1F01]); open(f'/tmp/ghcave_{w[0x1F01]:02X}.st', 'wb').write(e.save()); print('曲 %02X' % w[0x1F01])


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('6-6B'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0); put = e.data.memory.assign
    for _ in range(400): put(0x7E7599, '|u1', 0); put(0x7E7614, '|u1', S.data[NIGHT]); put(0x7E1CDE, '<u2', 1); e.step([]); songs(e.ram()[WRAM], e, had)
    open('/tmp/ghcave_in.st', 'wb').write(e.save())


def deep():
    had = [0x11]; p = Play('/tmp/ghcave_in.st', 'ghcave'); p.save = lambda *a: None
    for _ in range(1500): p.guard(); p.step(p.talk() or [])
    open('/tmp/ghcave_go.st', 'wb').write(p.e.save())
    carry(p, *DEEP, 10); was, t = None, 0
    for f in range(6000):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was: print(f, '段 %X' % now, cam(w)); was, t = now, f; open(f'/tmp/ghcave_{now:X}.st', 'wb').write(p.e.save())
        for a in range(0xE40, 0x1340, 0x40):
            if now == 7 and f - t == 500 and u(w, a) and u(w, a + 0x30) == GENOS: p.put(a + 0x24, 0)
        p.guard(); p.step(p.talk() or [])
        if now >= 0x15 and f - t > 200: break
    p.sheet()


def sea():
    import os; import gunhazard_stage as G; from PIL import Image
    p = Play('/tmp/ghcave_go.st', 'ghsea'); p.save = lambda *a: None; x, y = 900, 2350; carry(p, x, y, 16); seq, seen = [], {}
    for _ in range(100):
        c = cam(p.w()); p.put(SUIT + 0x16, x - c[0]); p.put(SUIT + 0x1A, y - c[1]); p.put(SUIT + 0x10, 0); p.guard(); p.step([]); G.veil(p.e.save(), '../../../../tmp_sea'); f = os.path.join(G.OUT, '../../../../tmp_sea.png')
        seq.append(seen.setdefault(np.array(Image.open(f))[:32].tobytes(), len(seen)))
    os.remove(f); print('水面の縦', two(p.w(), 0x1BB1), 'コマ', seq)


if __name__ == '__main__': {'sea': sea, 'deep': deep}.get(''.join(sys.argv[1:]), enter)()
