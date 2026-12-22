"""検証 353：レイノス2 の物（枠 1〜112。弾は除く）の、出た最初の f と消える最後の f の、自機からの位置（px）・寿命・耐久を、記録（＋0）と処理（＋4）ごとに集める。
 自機の耐久は保つ。会話で止まる状態は START で送る。 python3 l2ends.py 状態 f [押すキー]"""
import sys, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
import l2kinds
NAME = {}
for k, d in l2kinds.KINDS.items():
    for a in d.values(): NAME.setdefault(int(a, 16), k)   # 番地は任務で替わるので、名前は目安
st, F = sys.argv[1], int(sys.argv[2]); K = sys.argv[3].split(',') if len(sys.argv) > 3 else []
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read()); e.run(1)
OT = 0x06018824; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s16 = lambda v: v - 65536 if v >= 32768 else v
for i in range(120):
    if not e.peek16(0x06018A58) & 0x200: break
    e.step(['START'] if i % 8 < 2 else [])
T = {}; R = []; HP = e.peek16(0x060189A8)
for f in range(F):
    e.poke8(0x060189A8, HP >> 8); e.poke8(0x060189A9, HP & 255); e.step(K)
    for i in range(1, 113):
        a = OT + 120 * i; h = L(a + 4) & 0xFFFFFFF; t = T.get(i)
        p = (s16(e.peek16(a + 0x20) - 16384 & 65535) // 16, s16(e.peek16(a + 0x22) - 16384 & 65535) // 16)
        if h in (0, 0x6035374, 0x6035380) or t and max(abs(p[0] - t['p1'][0]), abs(p[1] - t['p1'][1])) > 100:   # 100 px より跳んだら別の物
            if t and t['b'] > 0: R.append((t, f - t['b']))
            T.pop(i, None)
            if h in (0, 0x6035374, 0x6035380): continue
            t = None
        if not t: t = T[i] = dict(b=f, h=h, p0=p, v0=(s16(e.peek16(a + 0x10)) / 16, s16(e.peek16(a + 0x12)) / 16))
        t.update(p1=p, hp=s16(e.peek16(a + 0x1C)))
G = collections.defaultdict(list)
for t, n in R:
    if n > 8 and t['h'] >= 0x60A0000: G[t['h']].append((t, n))   # 8 f 以下は飾り
for h, l in sorted(G.items()):
    print(st, NAME.get(h, ''), '%X' % h, '×%d' % len(l), '出', ' '.join('%d,%d' % t['p0'] for t, _ in l[:5]), '| 終', ' '.join('%d,%d' % t['p1'] + ('' if t['hp'] > 0 else '*') for t, _ in l[:5]), '| f', ' '.join(str(n) for _, n in l[:5]))
A = collections.Counter(t['h'] for t in T.values()); print(st, '残り', ' '.join('%s%X×%d' % (NAME.get(h, ''), h, n) for h, n in A.items())[:200])
