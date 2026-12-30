#!/usr/bin/env python3
"""面 9-3（ガルツァの基地）を終わりまで：妨害電波の装置（定義 D2C9）の前へ自機を運び、1 台ずつ壊す。1 台目の後の会話（段 3〜8）、全部を壊した後の段 10 と会話を見る。段と、装置を壊した所を並べ、状態を /tmp/ghamaz_<段>.st・_wreck.st に残す
  先に ghstage.py start 9-3 amaz と ghstage.py go amaz 128 60 3。   /tmp/venv/bin/python romtools/scratch/verify/ghgalza.py"""
import os
import sys

sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'), os.path.dirname(os.path.abspath(__file__))]
from ghplay import SUIT, Play, two, u

JAM, AT = 0xD2C9, [(1400, 360), (2088, 296), (2728, 648), (3304, 424), (2696, 136)]


def near(p, w, a, to, cam):   # 自機を、世界の px の所へ 1 f に 4 px まで寄せる
    now = two(w, a); p.put(a, (now + max(-4, min(4, to - cam - now))) & 0xFFFF); return abs(to - cam - now)


if __name__ == '__main__':
    p = Play('/tmp/ghamaz_3.st', 'c'); p.save = lambda *a: None; keep = lambda k: open(f'/tmp/ghamaz_{k}.st', 'wb').write(p.e.save()); i, left, was = 0, 0, None
    for f in range(3000):
        w = p.w(); p.guard(); at = u(w, 0x1CE4); talk = p.talk()
        if at != was: print(f, '段', at, flush=True); was = at; at > 3 and keep(at)
        if at >= 10: break
        if talk is None and i < len(AT):
            x, y = AT[i]; far = near(p, w, SUIT + 0x16, x - 90, two(w, 0x89)); near(p, w, SUIT + 0x1A, y, two(w, 0x8B)); p.put(SUIT + 0xC, 0); p.put(SUIT + 0x10, 0)
            for a in range(0xE40, 0x1340, 0x40):
                if u(w, a) and u(w, a + 0x30) == JAM and two(w, a + 0x24) > 0 and far < 8: print(f, '装置', i + 1, AT[i], '図', two(w, 0x89), two(w, 0x8B)); p.put(a + 0x24, 0); left = 120
            if left: left -= 1; i += not left
            if i and left == 1: keep('wreck')
        p.step(talk or [])
