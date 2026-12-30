"""ガンハザード：面 4-2 の砲艦を倒した後の、カミーラの動きを書く：ghcamil.py [f の数]
先に ghbarak.py（/tmp/ghbarak_ph8.st）。砲艦の耐久を 0 にして、定義 D9B0 の絵・位置・会話の間を並べ、床に降りた後の状態を /tmp/ghcamil_f300.st に残す"""
import sys
from ghplay import Play, cam, two, u

p, last = Play('/tmp/ghbarak_ph8.st', 'ghcamil'), None
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 2000):
    w = p.w(); c = cam(w)
    for a in range(0xE80, 0x1340, 0x40):
        if u(w, a + 0x30) == 0xBE7F and f == 20: p.put(a + 0x24, 0)
        if u(w, a) and u(w, a + 0x30) == 0xD9B0:
            k = u(w, a + 8), u(w, a + 0x3A)
            if k != last: last = k; print(f - 20, '段', u(w, 0x1CE4), f'絵 {k[0]:04X} 脚本 {k[1]:04X}', two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1])
    if f == 300: p.save('f300')
    p.guard(); t = p.talk(); p.step([] if t is None else t)
