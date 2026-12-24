"""検証 550：ヴァルケンで、盾を n f 構えて離し、撃つを押し続ける（または離して d f 目に 2 f だけ押す）と、弾の枠 $10F0〜 がいつ埋まるか（実）。python3 vshieldlag.py [状態]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = open('assets/original/romdata/states/%s.bin' % (sys.argv[1] if len(sys.argv) > 1 else 'st_after11b'), 'rb').read()
h = lambda m, a: struct.unpack_from('<H', m, a)[0]
def st(k): e.data.memory.assign(0x7E14D4, '<u2', 256); e.step(k); return bytes(e.ram()[0x7E0000])
def load(wp):
    e.load(S); m = st([])
    for i in range(12):
        if h(m, 0x1F0) == wp: break
        m = st(['X']); m = st(['X'])
        for _ in range(14): m = st([])
    for _ in range(50): m = st([])
    return m
num = lambda m: [s for s in range(0x10F0, 0x1286, 0x3A) if h(m, s)]
def run(wp, n, press, dirs=[], N=50):
    m = load(wp); g = h(m, 0x1F0)
    hs = []
    for f in range(n): m = st(['R'] + dirs); hs.append('%04X' % h(m, 0x14CA))
    p = set(num(m)); o = []; H = []
    for f in range(N):
        m = st((['Y'] if press(f) else []) + dirs); q = set(num(m)); k = '%04X' % h(m, 0x14CA)
        if q - p: o.append(f)
        if not H or H[-1][1] != k: H.append((f, k))
        p = q
    return g, sorted(set(hs)), o[:3], H[:4]
print('割り当て', [('%04X' % h(st([]), a)) for a in range(0x21A, 0x226, 2)])
for wp in (0, 1, 2, 3, 4): print('武器', wp, '盾なし', run(wp, 0, lambda f: True)[2:3], '30 f 構えて離し、押し続け', run(wp, 30, lambda f: True))
for n in (1, 3, 8, 15, 60): print('構えた長さ', n, run(0, n, lambda f: True))
for d in range(0, 8): print('離して', d, 'f 目に 2 f だけ押す', run(0, 30, lambda f: d <= f < d + 2)[2], end=' ')
print(); print('右を押しながら', run(0, 30, lambda f: True, ['RIGHT']))
