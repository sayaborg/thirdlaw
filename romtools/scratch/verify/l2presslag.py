"""検証 550：レイノス2 の自機の武器で、撃つボタンを押してから枠の弾数（＋8・＋18）が減るまでの f を、姿勢ごとに出す（実）。0 は押した f。
  python3 l2presslag.py 番号[,番号…] [状態]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; N = W.N; st = (sys.argv[2] if len(sys.argv) > 2 else 'l2_m1_play') + '.st'
P = {'立つ': ([], 30, []), '歩く': (['RIGHT'], 40, ['RIGHT']), '下': (['DOWN'], 30, ['DOWN']), '上': (['UP'], 30, ['UP']), '走る': (['RIGHT', 'R2'], 30, ['RIGHT', 'R2']), '宙': (['A'], 20, ['A']), '左へ返した直後': ([], 30, ['LEFT']), '盾を下ろした直後': (['R'], 30, [])}
def run(k, pre, n, now, again=0):
    W.load(st); e.run(2); W.setslot(2, k); e.run(10)
    for _ in range(n): e.step(pre)
    a = lambda: (W.slot(2)[4], W.slot(2)[9]); p = a(); o = []
    for f in range(130):
        b = ['B'] if f < 2 or (again and again <= f < again + 2) else []
        e.step(now + b); q = a()
        if q[0] < p[0] or q[1] < p[1] and q[0] <= p[0]: o.append(f)
        p = q
    return o[:3]
for k in map(int, sys.argv[1].split(',')):
    print(k, N.get(str(k)), ' '.join('%s%s' % (s, run(k, *v)) for s, v in P.items()), 'もう 1 回 60 f 後', run(k, [], 30, [], 60), flush=True)
