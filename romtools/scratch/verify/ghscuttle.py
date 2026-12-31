"""ガンハザード：面の終わりの爆発（7-5 の揚陸艇、7-6 の無人の艇）
  ghscuttle.py shore|sea [f]   爆発の出た f と場所、画面の 2 点の明るさを出す。始める状態は ghshore.py・ghsea.py が残す"""
import sys
from ghplay import Play, two, u

STATE = {'shore': '/tmp/ghshore_18.st', 'sea': '/tmp/ghsea_tts0_4000_2800.st'}
FIRE, CORE = 0x9F64, 0xCF4B   # 火の玉の係、艇の起爆部の定義
kind, n = sys.argv[1], int((sys.argv[2:] or [150])[0]); p = Play(STATE[kind], 'ghscuttle'); was = {}
for f in range(n):
    p.guard(); w = p.w()
    if kind == 'sea' and 10 < f < 60:
        for a in range(0xE80, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == CORE: p.put(a + 0x24, 0)
    p.step([]); p.talk(); w = p.w(); s = p.e.em.get_screen(); new = []
    for a in range(0x2C0, 0x740, 0x30):
        if u(w, a) == FIRE and was.get(a) != FIRE: new.append((two(w, a + 0x16) + u(w, 0x89), two(w, a + 0x1A) + u(w, 0x8B)))
        was[a] = u(w, a)
    print(f, '段 %X' % u(w, 0x1CE4), new, s[70, 30].tolist(), s[109, 148].tolist())
