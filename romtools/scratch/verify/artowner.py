"""検証 504：artseen.py が出した絵（状態・f・番号）の持ち主を探す。同じ操作で f まで進め、その絵のまん中に近い物 3 つの、枠・処理・ずれを出す。使い方：python3 artowner.py v|l2 状態:f:番号 …（番号は v が物の絵の名前 3 桁、l2 が src の 16 進）"""
import sys, gzip, glob; sys.path[:0] = ['romtools', 'romtools/scratch/verify', 'tools']
g = sys.argv[1]; D = 'assets/original/romdata/states/'; S = lambda v: v - 65536 if v > 32767 else v; T = sorted((s.split(':') for s in sys.argv[2:]), key=lambda t: (t[0], int(t[1])))
if g == 'l2':
    from saturn_emu import Sat
    from leynos2_vdp1 import parse, cmds
    e = Sat(); e.run(2); P = {q.split('/')[-1][:-6]: q for q in glob.glob(D + '**/*.st.gz', recursive=True)}; load = lambda st: e.load(gzip.open(P[st]).read()); W = e.peek16; K = ['RIGHT', 'B']
    def hold(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    def pics(n): return [(sum(p[0] for p in c['xy']) / 4, sum(p[1] for p in c['xy']) / 4) if c['cmd'] == 2 else (c['xy'][0][0] + c['w'] / 2, c['xy'][0][1] + c['h'] / 2) for c in cmds(parse(e.save())[0]) if c['cmd'] <= 2 and c['src'] == n]
    def objs():
        z = W(0x06018A14) / 256; B = 0x06018824; O = []; px, py = (S(W(B + 360 + k)) / 16 for k in (0x20, 0x22))
        for n in range(3, 300):
            a = B + 120 * n; h = W(a + 4) << 16 | W(a + 6)
            if h: O.append((n, '%08X' % h, 160 + (S(W(a + 0x20)) / 16 - px) * z, 160 + (S(W(a + 0x22)) / 16 - py) * z, S(W(a + 0x1C))))
        return O
else:
    from emu import Emu
    from snesgfx import parse2, obj_list
    e = Emu('v'); load = lambda st: e.load(open(D + st + '.bin', 'rb').read()); K = ['RIGHT', 'Y']
    def hold(): e.data.memory.assign(0x7E14D4, '<u2', 400)
    def pics(n): return [(o['x'] + o['size'] / 2, o['y'] + o['size'] / 2) for o in obj_list(parse2(e.save()), 3) if o['name'] == n and o['y'] < 224]
    def objs():
        m = bytes(e.ram()[0x7E0000]); w = lambda a: int.from_bytes(m[a:a + 2], 'little'); O = [(0, '自機', S(w(0x14EC)), S(w(0x14F0)), 0)]
        return O + [('%04X' % a, '%04X' % w(a), S(w(a + 0x22)), S(w(a + 0x26)), S(w(a + 0xA))) for a in range(0x1578, 0x1E00, 0x3A) if w(a)]
cur, f = None, 0
for st, ff, n in T:
    ff, n = int(ff), int(n, 16)
    if st != cur: load(st); cur, f = st, -1
    while f < ff: f += 1; hold(); e.step(K if f % 40 < 30 else [])
    q = pics(n)
    for x, y in q[:2]: print(st, f, '%X' % n, '画面 (%d, %d)' % (x, y), ' / '.join('%s %s (%+d, %+d) 耐久 %d' % (o[0], o[1], o[2] - x, o[3] - y, o[4]) for o in sorted(objs(), key=lambda o: abs(o[2] - x) + abs(o[3] - y))[:3]))
    if not q: print(st, f, '%X' % n, '見つからない')
