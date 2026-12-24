# レイノス2：2 つ目の武器（枠 1。始めは MSL.45-A）のボタン X と、主武器のボタン B・Y を重ねる（検証 624 章）。残り数（枠 0・1・2）が減った f と、構えた武器の印 $060FB7C0 が替わった f を並べる
#  使い方：python3 -W ignore romtools/scratch/verify/l2subfire.py [状態]
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e; st = sys.argv[1] if len(sys.argv) > 1 else 'l2_m1_play.st'; R = ['RIGHT']
T = {'X を押し続ける': [(['X'], 90)], 'X を 4 f・4 f の連打': [(['X'], 4), ([], 4)] * 12, 'X を 4 f・30 f おき': [(['X'], 4), ([], 30)] * 3, 'B を押し続け、20 f 目に X 4 f': [(['B'], 20), (['B', 'X'], 4), (['B'], 60)],
     'X を押し続け、10 f 目から B': [(['X'], 10), (['X', 'B'], 60)], 'B と X を同時に 4 f、離す、B': [(['B', 'X'], 4), ([], 10), (['B'], 60)], '歩きながら X': [(R, 10), (R + ['X'], 4), (R, 40)], '跳びながら X': [(['A'], 14), (['A', 'X'], 4), (['A'], 30)],
     'ダッシュ中に X': [(R + ['R2'], 20), (R + ['R2', 'X'], 4), (R + ['R2'], 30)], '盾を構えて X': [(['R'], 20), (['R', 'X'], 4), (['R'], 30)], 'Y を 4 回（4 f 押し、30 f 離す）': [(['Y'], 4), ([], 30)] * 4, 'Y を押し続ける': [(['Y'], 80)], 'Y で構え、B 4 f・離す 4 f・B': [(['Y'], 4), ([], 30), (['B'], 4), ([], 4), (['B'], 30)], 'Y で構え、X、Y': [(['Y'], 4), ([], 30), (['X'], 4), ([], 30), (['Y'], 4)],
     }
for lab, seq in T.items():
    W.load(st); e.run(10); n = [W.slot(i)[4] for i in (0, 1, 2)]; f = 0; o = []; u = e.peek16(0x060FB7C0)
    for k, m in seq:
        for _ in range(m):
            e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(k); f += 1; q = [W.slot(i)[4] for i in (0, 1, 2)]
            if e.peek16(0x060FB7C0) != u: u = e.peek16(0x060FB7C0); o.append((f, '構え %04X' % u))
            for i in range(3):
                if q[i] < n[i]: o.append((f, '枠%d' % i))
            n = q
    print(lab, o[:14], '照準の印 %04X' % e.peek16(0x06018996), flush=True)
