# ヴァルケン・レイノス：物どうしの前後。画面の物の表での順（小さいほど手前）を、自機・敵・弾などの処理ごとに出す（検証 411 章）
# 使い方：python3 -W ignore romtools/scratch/verify/objorder.py v|l 状態[,…] [フレーム数 480]
import sys, struct, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
g, sts = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 480
if g == 'v':
    from emu import Emu; from snesgfx import parse2, obj_list; e = Emu('v'); D = 'assets/original/romdata/states/'
else:
    from leynos_watch import emu, mem, w16, s16, D, SLOTS; from mdgfx import parse, sprites; e = emu()
def look():
    if g == 'v':
        e.data.memory.assign(0x7E14D4, '<u2', 232); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        return [(o['x'] + o['size'] // 2, o['y'] + o['size'] // 2, o['i'], o['pri']) for o in obj_list(parse2(e.save()), 3) if o['y'] < 224 and o['x'] > -32], [(S(q + 0x22), S(q + 0x26), '自機' if q == 0x14CA else '%04X' % W(q)) for q in range(0x600, 0x1A00, 2) if q == 0x14CA or (W(q + 2) in (0x8283, 0x8483) and W(q) > 0x7FFF)]
    e.data.memory.assign(0xFFB044, '|u1', 16); m = mem(e); return [(s['x'] + 4 * s['w'], s['y'] + 4 * s['h'], k, s['pri']) for k, s in enumerate(sprites(parse(e.save()), True)) if -32 < s['x'] < 320 and -32 < s['y'] < 224], [(s16(w16(m, a + 12)), s16(w16(m, a + 8)), '自機' if a == 0xB030 else '%04X' % w16(m, a)) for a in SLOTS if w16(m, a)]
for st in sts.split(','):
    e.load(open(D + st + '.bin', 'rb').read()); R = collections.defaultdict(list); pair = collections.defaultdict(collections.Counter)
    for f in range(N):
        if f % 8 == 0:
            L, O = look(); q = {}
            for x, y, i, p in L:
                d = min(((abs(a - x) + abs(b - y), k) for a, b, k in O), default=(999, '')); 
                if d[0] < 24: q.setdefault(d[1], []).append((i, p)); R[d[1]].append(i)
            if '自機' in q:
                own = np.median([i for i, _ in q['自機']])
                for k, v in q.items():
                    if k != '自機': pair[k]['手前' if np.median([i for i, _ in v]) < own else '奥'] += 1
        e.step((['RIGHT'] if f % 300 < 200 else ['LEFT']) + (['B'] if f % 90 < 45 else []) + (['Y'] if g == 'v' else ['A']))
    print(st, '自機の順の中央', np.median(R['自機']) if R['自機'] else None, '自機より', {k: dict(c) for k, c in sorted(pair.items(), key=lambda q: -sum(q[1].values()))[:14]})
