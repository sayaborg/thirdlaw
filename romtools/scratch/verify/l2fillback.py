# レイノス2：使うと減って戻る武器（レーザー・SCREEN・PUNCH・S-COBRA）と、弾倉・盾・力が、持っている間・持っていない間に戻るか（検証 422 章）
#  使い方：python3 romtools/scratch/verify/l2fillback.py 武器の番号…  （枠 2 番に入れ、選んでいない側は、選んでいる枠の欄 $060FB7E7（枠 2 番は 3）に 0 を書く。弾倉の欄を 1/4 にして 200 f）
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; P16 = lambda a, v: (e.poke8(a, v >> 8), e.poke8(a + 1, v & 255))
for k in map(int, sys.argv[1:]):
    for held in (True, False):
        W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(5); full = W.slot(2)[4]; held or e.poke8(0x060FB7E7, 0)
        e.run(20); before = W.slot(2)[4]; P16(W.SLOT + 128 + 8, max(1, before // 4)); r0 = W.slot(2); L = [r0[4]]
        for f in range(200):
            e.run(1)
            if f in (0, 1, 2, 49, 99, 199): L.append(W.slot(2)[4])
        print(k, W.N.get(str(k)), '枠', e.peek8(0x060FB7E7), '選んでいる' if held else '選んでいない', '満タン', full, '残り', L, '予備', r0[9], W.slot(2)[9], flush=True)
