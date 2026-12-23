# 銃・腕の絵は環境変数 ARM（16 進、, 区切り）で除く。胴は、画面の点がいちばん近い物に付け、脚の絵は、いちばん近い胴に付ける
# 銃・腕の絵は環境変数 ARM（16 進、, 区切り）で除く。胴は、画面の点がいちばん近い物に付け、脚の絵は、いちばん近い胴に付ける
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import struct, math
from collections import defaultdict, Counter
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
from leynos2_sprites import ramof, objects
st, a0, col, body, N = sys.argv[1], int(sys.argv[2], 16), {int(c, 16) for c in sys.argv[3].split(',')}, {int(c, 16) for c in sys.argv[4].split(',')}, int(sys.argv[5]); ARM = {int(c, 16) for c in os.environ.get('ARM', '0').split(',')}; AT = sys.argv[6].split(';') if len(sys.argv) > 6 else None
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); OT = 0x06018824; s16 = lambda v: v - 65536 if v >= 32768 else v; G = defaultdict(lambda: dict(n=0, st=Counter(), vx=[], vy=[], f=[], pos=defaultdict(list)))
who = [n for n in list(range(81, 113)) + list(range(9, 19)) if a0 <= (e.peek16(OT + 120 * n + 4) << 16 | e.peek16(OT + 120 * n + 6)) < a0 + 0x900]
STEP = int(os.environ.get("STEP", 2)); SEQ, last = 'SEQ' in os.environ, {}   # SEQ=1：物ごとに、絵か段が替わった f を順に出す
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    if AT and f % 60 == 0 and who:
        o = OT + 120 * who[0]
        for k, v in zip((0x20, 0x22), AT[f // 60 % len(AT)].split(',')): v = 0x4000 + 16 * int(v); e.poke8(o + k, v >> 8); e.poke8(o + k + 1, v & 255)
    e.step([])
    if f % STEP: continue
    b = e.save(); ram = ramof(b); H = 0x100000; L = lambda a: struct.unpack('>i', ram[H + a:H + a + 4])[0]; z = e.peek16(0x06018A14) / 256; m = int(st[st.index('_m') + 2]) if '_m' in st else 3
    c0 = [L(0x18960 + 0x9C) / 16 + 1024 - L(0x2F954) / 16, L(0x18960 + 0xA0) / 16 + 1024 - L(0x2F958) / 16]; O = [(n, 160 / z + c0[0] + x, 112 / z + c0[1] + y) for n, h, x, y in objects(ram, m) if n in who]
    C = [c for c in cmds(parse(b)[0]) if c['cmd'] == 2 and c['colr'] >> 7 in col]; mid = lambda c: (sum(p[0] for p in c['xy']) / 4 / z, sum(p[1] for p in c['xy']) / 4 / z); T = [c for c in C if c['src'] in body]; near = lambda c: min(T, key=lambda t: math.dist(mid(c), mid(t)))
    for t in T:
        tx, ty = mid(t); q = t['xy']; left = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]) < 0; K = []
        for c in C:
            x, y = mid(c); p = c['xy']
            if c['src'] in body or c['src'] in ARM or math.hypot(x - tx, y - ty) > 32 or near(c) is not t or abs(p[1][1] - p[0][1]) > 1: continue
            K.append(('%X' % c['src'], c['w'], c['h'], round((x - tx) * (1 if left else -1), 1), round(y - ty, 1)))
        g = G['%X' % t['src'], tuple(dict.fromkeys('%s:%d×%d' % k[:3] for k in K))]; g['n'] += 1; g['f'].append(f)
        o = min(O, key=lambda o: math.hypot(o[1] - tx, o[2] - 24 - ty), default=None)
        if o and math.hypot(o[1] - tx, o[2] - 24 - ty) < 30: n = o[0]; g['st']['%04X' % e.peek16(0x06018800 + 120 * n + 38)] += 1; g['vx'].append(s16(e.peek16(OT + 120 * n + 0x10)) / 16); g['vy'].append(s16(e.peek16(OT + 120 * n + 0x12)) / 16)
        if o and SEQ and math.hypot(o[1] - tx, o[2] - 24 - ty) < 30: k2 = (g and '%X' % t['src'], tuple(k[0] for k in K), '%04X' % e.peek16(0x06018800 + 120 * n + 38)); (last.get(n) != k2) and print('  物', n, 'f', f, '胴と脚', k2[0], ' '.join(k2[1]), '足の段', k2[2], '速さ 横 %.1f 縦 %.1f' % (g['vx'][-1], g['vy'][-1])); last[n] = k2
        for k in K: g['pos'][k[0]].append(k[3:])
print(st, '%X' % a0, '物', who)
for (t, k), g in sorted(G.items(), key=lambda q: -q[1]['n']):
    if g['n'] < 2: continue
    print('胴', t, 'f', g['n'], '始め', g['f'][0], '足の段', dict(g['st'].most_common(4)), '速さ 横 %.1f〜%.1f 縦 %.1f〜%.1f' % (min(g['vx']), max(g['vx']), min(g['vy']), max(g['vy'])) if g['vx'] else '')
    for s in k: P = g['pos'][s.split(':')[0]]; print('    ', s, '横 %s〜%s 縦 %s〜%s' % (min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P)))
