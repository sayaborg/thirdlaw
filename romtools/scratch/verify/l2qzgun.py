# レイノス2 任務 7：QZ の部品（物 101〜112）の砲の絵が、砲の向きで回るか（検証 483 章）。使い方：python3 l2qzgun.py [f の数] [画面を置く所]
# l2_begin_m7 から、自機は動かさず耐久だけ保つ。120 f ごとに、軸に沿わない（＝回して描いた）QZ の色の組の絵と、いちばん近い部品・そのずれを並べる
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import struct, math
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
from leynos2_sprites import ramof
NF = int(sys.argv[1]) if len(sys.argv) > 1 else 600; OUT = sys.argv[2] if len(sys.argv) > 2 else None; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); H = 0x100000
for f in range(NF + 1):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
    if f % 120 or not f: continue
    b = e.save(); r = ramof(b); L = lambda a: struct.unpack('>i', r[H + a:H + a + 4])[0]; z = struct.unpack('>H', r[H + 0x18A14:H + 0x18A16])[0] / 256; c0 = [L(0x18960 + 0x9C) / 16 + 1024 - L(0x2F954) / 16, L(0x18960 + 0xA0) / 16 + 1024 - L(0x2F958) / 16]; P = []
    for n in range(101, 113):
        w = struct.unpack('>60H', r[H + 0x18824 + 120 * n:H + 0x18824 + 120 * n + 120])
        if w[2] == 0x60A: P.append((n, w[4], 160 + z * (c0[0] + (w[16] - 0x4000) / 16), 112 + z * (c0[1] + (w[17] - 0x4000) / 16)))
    print('f', f, '部品', [(p[0], round(p[2]), round(p[3])) for p in P])
    for c in cmds(parse(b)[0]):
        if c['cmd'] != 2 or c['colr'] not in (0x2500, 0x21A0): continue
        q = c['xy']; dx, dy = q[1][0] - q[0][0], q[1][1] - q[0][1]
        if not dx or not dy: continue
        x, y = sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4; k = min(P, key=lambda p: math.hypot(p[2] - x, p[3] - y)); print('   絵 %X %d×%d 向き %d° 近い部品 %d（番号 %d）ずれ %d,%d' % (c['src'], c['w'], c['h'], round(math.degrees(math.atan2(dy, dx))), k[0], k[1], round((x - k[2]) / z), round((y - k[3]) / z)))
    if OUT: e.img().save('%s/qz_%d.png' % (OUT, f))
