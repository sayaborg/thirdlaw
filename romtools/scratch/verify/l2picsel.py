# レイノス2：物体の近くに描かれる絵（絵の番地・大きさ・色の組・回して描くか）が、時間でいくつあるか（検証 482 章）。使い方：python3 l2picsel.py 状態 処理の番地（始めから 0x900 まで） 広さ px f の数
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import struct, math
from collections import defaultdict
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
from leynos2_sprites import ramof, objects
st, a0, R, N = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); S = defaultdict(list)
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
    if f % 4: continue
    b = e.save(); ram = ramof(b); H = 0x100000; Lr = lambda a: struct.unpack('>i', ram[H + a:H + a + 4])[0]; z = struct.unpack('>H', ram[H + 0x18A14:H + 0x18A16])[0] / 256
    cam = [Lr(0x18960 + 0x9C) / 16 + 1024 - Lr(0x2F954) / 16, Lr(0x18960 + 0xA0) / 16 + 1024 - Lr(0x2F958) / 16]; v1, _, _ = parse(b); C = [c for c in cmds(v1) if c['cmd'] == 2]
    for n, h, rx, ry in objects(ram, int(st[st.index('m') + 1]) if '_m' in st else 0):
        if not a0 <= h < a0 + 0x900: continue
        sx, sy = 160 + z * (cam[0] + rx), 112 + z * (cam[1] + ry)
        if not -40 < sx < 360 or not -40 < sy < 264: continue
        for c in C:
            x = sum(p[0] for p in c['xy']) / 4 - sx; y = sum(p[1] for p in c['xy']) / 4 - sy
            if abs(x) < R and abs(y) < R: S[(n, '%X' % c['src'], c['w'], c['h'], '%X' % (c['colr'] >> 7), 'まわす' if c['xy'][1][0] != c['xy'][0][0] and c['xy'][1][1] != c['xy'][0][1] else '')].append((f, round(math.degrees(math.atan2(c['xy'][1][1] - c['xy'][0][1], c['xy'][1][0] - c['xy'][0][0])))))
for k, v in sorted(S.items()): print(k, len(v), '角', sorted({q for _, q in v})[:14], '初めの f', v[0][0])
