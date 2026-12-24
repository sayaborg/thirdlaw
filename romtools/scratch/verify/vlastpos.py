"""検証 353：ヴァルケンで、倒されずに消えた物の、最後の f の画面の位置（＋22・＋26）と、出てからの f を、出た時の処理ごとに集める。自機の耐久は保つ。 python3 vlastpos.py 状態 f [押すキー]"""
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
S, F, K = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(',') if len(sys.argv) > 3 else []
e = Emu('v'); e.load(open(f'assets/original/romdata/states/{S}.bin', 'rb').read())
R = collections.defaultdict(list); X = collections.Counter(); T = {}; cam = None
for f in range(F):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
    e.step(K); m = e.ram()[0x7E0000]; W = lambda a: int(m[a]) | int(m[a + 1]) << 8; s = lambda a: W(a) - 65536 if W(a) & 32768 else W(a)
    for a in range(0x1578, 0x17BD, 0x3A):   # 敵の枠
        h, t = W(a), T.get(a); live = h >= 0x8000 and W(a + 2) in (0x8283, 0x8483)
        if not live or t and t['hp0'] != 0 and abs(s(a + 0x22) - t['x']) > 100:
            if t and t['born'] > 0:
                if t['hp'] > 0 or t['hp0'] <= 0: R[t['h']].append((t['x'], t['y'], f - t['born'], t['now']))
                else: X[t['h']] += 1
            T.pop(a, None)
            if not live: continue
            t = None
        if not t: t = T[a] = {'born': f, 'h': h, 'hp0': s(a + 0xA)}
        t.update(x=s(a + 0x22), y=s(a + 0x26), hp=s(a + 0xA), now=h)
r = lambda l: (lambda u: ','.join('%g' % x for x in u) if len(u) < 5 else '%g〜%g' % (u[0], u[-1]))(sorted(set(l)))
for h in sorted({*R, *X}): l = R[h]; print(S, '%04X' % h, '消えた', len(l), '倒れた', X[h], '横', r([q[0] for q in l]), '縦', r([q[1] for q in l]), 'f', r([q[2] for q in l]), '中央', sorted(q[2] for q in l)[len(l) // 2] if l else '-', '終わり', ','.join(sorted({'%04X' % q[3] for q in l}))[:40])
for a, t in T.items():
    if t['born'] > 0 and F - t['born'] > 600: print(S, '残り中 %04X' % t['h'], F - t['born'], 'f 横', t['x'], '縦', t['y'])
