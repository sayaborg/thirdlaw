# レイノスの実機：いくつもの状態を続けて動かし、敵の弾を出した敵（出た f に一番近い敵。60 px まで）の、出た時の処理の番地ごとに、弾の数・画面に居た f・同じ敵が続けて撃った間（f。面の時計 $8076 が進む f だけ）を並べる（検証 602 章。vfiregap.py・firegap_proto.js と並べる）。使い方：python3 lyfiregap.py f数 状態...
import sys, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from leynos_watch import Emu, mem, w16
s16 = lambda v: v - 65536 if v > 32767 else v; N = int(sys.argv[1]); e = Emu('l')
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/leynos/' + st + '.bin', 'rb').read()); e.data.update_ram(); live = {}; sh = {}; last = {}; f = 0; clk = None; dead = 0
    C = collections.Counter(); S = collections.Counter(); G = collections.defaultdict(collections.Counter); H = collections.defaultdict(collections.Counter)
    while f < N and dead < 2000:
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step((['RIGHT'] if f // 240 % 2 == 0 else ['LEFT']) + (['B'] if f % 90 < 20 else [])); m = mem(e); c = w16(m, 0x8076)
        if c == clk: dead += 1; continue
        clk = c; f += 1; P = lambda s: (s16(w16(m, s + 0xC)), s16(w16(m, s + 8)))
        for s in range(0xB1E8, 0xB710, 0x2C):
            h = w16(m, s)
            if not h: live.pop(s, None); last.pop(s, None); continue
            if s not in live: live[s] = '%04X' % h
            x, y = P(s); S[live[s]] += 0 <= x < 320 and 0 <= y < 224
        for s in range(0xACC0, 0xB030, 0x2C):
            h = w16(m, s)
            if not h or s < 0xAE78 and h != 0x6FE4: sh.pop(s, None); continue
            p = P(s); o = sh.get(s); sh[s] = p
            if o and abs(o[0] - p[0]) <= 40 and abs(o[1] - p[1]) <= 40: continue
            q = min([(max(abs(P(t)[0] - p[0]), abs(P(t)[1] - p[1])), t) for t in live] or [(999, 0)]); k = live[q[1]] if q[0] <= 60 else '----'; C[k] += 1; H[k]['%04X' % h] += 1
            if k != '----':
                if q[1] in last: G[k][f - last[q[1]]] += 1
                last[q[1]] = f
    print('==', st, 'f', f)
    for k, n in C.most_common(): print('  敵', k, '弾', n, '画面に居た f', S[k], '間', ' '.join('%d×%d' % q for q in sorted(G[k].items(), key=lambda q: -q[1])[:7]), '弾の処理', dict(H[k]))
