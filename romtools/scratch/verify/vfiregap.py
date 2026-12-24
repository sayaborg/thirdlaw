# ヴァルケンの実機：いくつもの状態を続けて動かし、敵の弾を出した敵（出た f に一番近い敵。60 px まで）の処理の番地ごとに、弾の数・同じ敵が続けて撃った間（f）・敵が画面に居た f を並べる（検証 602 章）。使い方：python3 vfiregap.py f数 状態...
import sys, struct, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from emu import Emu
e = Emu('v'); s16 = lambda v: v - 65536 if v > 32767 else v; N = int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); e.data.update_ram(); live = {}; C = collections.Counter(); G = collections.defaultdict(collections.Counter); P = collections.Counter(); last = {}; H = collections.defaultdict(collections.Counter)
    for f in range(N):
        r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]
        if w(0x14D4) == w(0x14FE):
            for a in (0x7E14D4, 0x7E14FE): e.data.memory.assign(a, '|u1', 0); e.data.memory.assign(a + 1, '|u1', 1)
        e.step((['A'] if f % 16 < 3 else []) + (['RIGHT'] if f // 240 % 2 == 0 else ['LEFT']) + (['B'] if f % 90 < 20 else [])); r = e.ram()[0x7E0000]; now = {}
        F = [(o, w(o), s16(w(o + 0x22)), s16(w(o + 0x26))) for o in range(0x1578, 0x17F6, 0x3A) if w(o)]
        for o, h, x, y in F: P['%04X' % h] += 0 <= x < 256 and 0 <= y < 224
        for t in range(0x1286, 0x14CA, 0x3A):
            if w(t): now[t] = (w(t), s16(w(t + 0x22)), s16(w(t + 0x26)))
        for t, (h, x, y) in now.items():
            if t in live and live[t][0] == h and abs(x - live[t][1]) <= 40 and abs(y - live[t][2]) <= 40: continue
            q = min([(max(abs(a - x), abs(b - y)), o, k) for o, k, a, b in F] or [(999, 0, 0)]); k = '%04X' % q[2] if q[0] <= 60 else '----'; C[k] += 1; H[k]['%04X' % h] += 1
            if k != '----':
                if q[1] in last: G[k][f - last[q[1]]] += 1
                last[q[1]] = f
        for o in list(last):
            if not w(o): del last[o]
        live = now
    r = e.ram()[0x7E0000]; print('==', st)
    for k, n in C.most_common(): print('  敵', k, '弾', n, '画面に居た f', P[k], '間', ' '.join('%d×%d' % q for q in sorted(G[k].items(), key=lambda q: -q[1])[:7]), '弾の処理', dict(H[k]))
