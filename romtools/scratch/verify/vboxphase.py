"""検証 570：ヴァルケンの物（$1578〜、0x3A ごと）の処理の番地ごとに、当たりの箱の行（+8）と耐久（+A）の替わりを、置いてある状態を進めながら全部拾う。箱は [左, 右の幅, 上, 高さ] のまま読まず、空（8026）かどうかと行の番地だけ出す。
 python3 vboxphase.py 進める f [状態の頭] [倒す f：この f に、物の耐久を −1 にする]。倒した場合は、倒したあとに替わった処理だけに * を付ける"""
import sys, glob, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
N = int(sys.argv[1]); pre = sys.argv[2] if len(sys.argv) > 2 else 'st_s'; K = int(sys.argv[3]) if len(sys.argv) > 3 else None; e = Emu('v'); late = {}; S = collections.defaultdict(set)
for p in sorted(glob.glob('assets/original/romdata/states/' + pre + '*.bin')):
    try: e.load(open(p, 'rb').read())
    except Exception as x: continue
    n = os.path.basename(p)[3:-4]
    was = {}; dead = 0; e.data.update_ram()
    for f in range(0, N, 2):
        if K is not None and f >= K and not dead:
            dead = 1
            for s in was:
                if was[s] >= 0x8000: e.data.memory.assign(0x7E0000 + s + 10, '|u1', 255); e.data.memory.assign(0x7E0000 + s + 11, '|u1', 255)
        if K is not None: e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
        for _ in range(2): e.step([])
        B = e.data.memory.blocks; k0 = max(k for k in B if k <= 0x7E1578); r = B[k0]; o0 = 0x7E0000 - k0
        for s in range(0x1578, 0x17BD, 0x3A):
            q = lambda o: r[o0 + s + o] | r[o0 + s + o + 1] << 8
            if dead and q(0) >= 0x8000 and was.get(s, 0) >= 0x8000 and was[s] != q(0): late.setdefault(q(0), set()).add('%04X' % was[s])
            was[s] = q(0)
            if q(0) >= 0x8000: S[q(0)].add((q(8), n))
for h in sorted(S):
    b = collections.defaultdict(set)
    for x, n in S[h]: b[x].add(n)
    print('%04X' % h + ('* ← ' + ','.join(sorted(late[h])[:5]) + ' :' if h in late else ''), ' '.join(('空' if x == 0x8026 else '%04X' % x) + '(' + str(len(v)) + ':' + sorted(v)[0] + ')' for x, v in sorted(b.items())))
