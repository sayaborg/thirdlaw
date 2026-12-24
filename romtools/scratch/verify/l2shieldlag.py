"""検証 550：レイノス2 で、盾を n f 構えて離し、撃つを押し続けるか d f 目に 2 f だけ押すと、枠 2 の弾がいつ減るか（実）。python3 l2shieldlag.py"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; hs = lambda: '%08X' % (e.peek16(0x06018960 + 0x1C) << 16 | e.peek16(0x06018960 + 0x1E))
def run(k, n, press, dirs=[], N=50):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(30)
    for f in range(n): e.step(['R'] + dirs)
    p = W.slot(2)[4]; o = []
    for f in range(N):
        e.step((['B'] if press(f) else []) + dirs); q = W.slot(2)[4]
        if q < p: o.append(f)
        p = q
    return o[:3]
for k in (13, 20, 30, 9, 47): print('武器', W.N[str(k)], '盾なし', run(k, 0, lambda f: True), '30 f 構えて離し、押し続け', run(k, 30, lambda f: True), flush=True)
for n in (1, 3, 8, 15, 60): print('構えた長さ', n, run(13, n, lambda f: True), flush=True)
for d in range(0, 9): print('離して', d, 'f 目に 2 f だけ', run(13, 30, lambda f: d <= f < d + 2), end=' ', flush=True)
print(); print('右を押しながら', run(13, 30, lambda f: True, ['RIGHT']), '宙', run(13, 20, lambda f: True, ['A']))
