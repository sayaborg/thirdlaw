"""検証 353：レイノスで、倒されずに消えた物の、最後の f の位置（横 ＋C・縦 ＋8、画面 px）・速さと、出てからの f を種類（出た時の処理）ごとに集める。
 耐久が 0 以下になった物・得点の付いた物は別に数える。 python3 lylastpos.py 状態 f [出やすさ 16 進]"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); rate = int(sys.argv[3], 16) if len(sys.argv) > 3 else 0x200
e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
R = collections.defaultdict(list); K = collections.Counter(); T = {}; m = mem(e); HP = w16(m, 0xB044)   # 自機の耐久（＋$14）を保つ
for f in range(F):
    w(0xF0BC, rate); w(0xB044, HP); e.step([]); m = mem(e)
    for a in range(0xB05C, 0xB710, 0x2C):
        h = w16(m, a); t = T.get(a)
        if h == 0:
            if t and t['born'] > 0:
                (R[t['h']].append((t['x'], t['y'], t['vx'], t['vy'], f - t['born'], t['now'])) if 0 < t['hp'] < 128 else K.update([t['h']]))
            T.pop(a, None); continue
        if not t: t = T[a] = {'born': f, 'h': h}
        t.update(x=s32(m, a + 12), y=s32(m, a + 8), vx=s32(m, a + 0x1E), vy=s32(m, a + 0x22), hp=int(m[a + 0x14]) if m[a + 0x14] is not None else 0, now=h)
r = lambda l: (lambda u: ','.join('%g' % x for x in u) if len(u) < 5 else '%g〜%g' % (u[0], u[-1]))(sorted(set(round(v, 1) for v in l)))
for h, l in sorted(R.items()): print(S, '%X' % h, '消えた', len(l), '倒れた', K[h], '横', r([q[0] for q in l]), '縦', r([q[1] for q in l]), '速さ', r([q[2] for q in l]), r([q[3] for q in l]), 'f', r([q[4] for q in l]), '中央', sorted(q[4] for q in l)[len(l) // 2] if l else '-', '終わりの処理', ','.join(sorted({'%X' % q[5] for q in l}))[:40])
