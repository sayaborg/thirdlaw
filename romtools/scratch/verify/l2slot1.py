# レイノス2：枠 1（ボタン X）に誘導弾でない武器を入れた時、手に構えるか・B の武器と同時に撃てるか（検証 625 章）。使い方：python3 -W ignore romtools/scratch/verify/l2slot1.py [武器の番号…]
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e
def run(k, seq):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(1, k); e.run(8); n = [W.slot(i)[4] for i in (1, 2)]; u = e.peek16(0x060FB7C0); f = 0; o = []
    for b, m in seq:
        for _ in range(m):
            e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(b); f += 1; q = [W.slot(i)[4] for i in (1, 2)]; v = e.peek16(0x060FB7C0)
            if v != u: u = v; o.append('%d:構え%04X' % (f, v))
            for i in (0, 1):
                if q[i] < n[i]: o.append('%d:枠%d' % (f, i + 1))
            n = q
    return o[:14]
for k in map(int, sys.argv[1:] or (41, 13, 28, 35, 55, 59, 65)):
    print(k, W.N.get(str(k)), '｜X 押し続け', run(k, [(['X'], 60)]), '｜X 4 f・離す・X', run(k, [(['X'], 4), ([], 20), (['X'], 40)]), '｜B を続けて X', run(k, [(['B'], 12), (['B', 'X'], 30)]), flush=True)
