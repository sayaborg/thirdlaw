"""ガンハザード 面 5-8 の、殴る機体（定義 B4CE）の 1 つの動きを f ごとに：係（＋0）・絵（＋8）・横縦（画面）・速さ・自機の耐久と速さ。ghcap_fist.py [f 数]"""
import sys
from ghplay import SUIT, Play, cam, four, two, u
FOE = 0xB4CE
p = Play('/tmp/ghcap_0.st', 'ghfist'); last = {}
for f in range(int((sys.argv + ['2500'])[1])):
    w = p.w(); c = cam(w); hp = two(w, SUIT + 0x24); L = [a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == FOE]
    for a in L[:1]:
        k = (u(w, a), u(w, a + 8))
        if k != last.get(a): last[a] = k; print(f, f'{a:X} 係 {k[0]:04X} 絵 {k[1]:04X} 札 {u(w, a + 0x34):04X}', '横', two(w, a + 0x16), '縦', two(w, a + 0x1A), '速さ %.2f %.2f' % (four(w, a + 0xC), four(w, a + 0x10)), '自機', two(w, SUIT + 0x16), two(w, SUIT + 0x1A), '耐久', hp, '速さ %.2f' % four(w, SUIT + 0xC), flush=True)
    if hp < 900: p.put(SUIT + 0x24, 1000)
    t = p.talk(); p.step(t if t is not None else ['RIGHT'] * (f < 260))
