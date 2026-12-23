# レイノス2 任務 6：止まった砲 R19 の絵が、添え値（物の ＋8）ごとにどれか・砲の向きでどう回るか（検証 483 章）。使い方：python3 l2r19pic.py 状態 物の番号,… [絵を置く所]
# 物の位置（＋0x20・＋0x22。自機からの差 1/16 px ＋ 0x4000）を自機の右 90 px・上 50 px に書き直して画面へ入れ、近くに描かれた命令（絵の番地・大きさ・色・四角）を並べる。地図と弾と自機の色の組は除く
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import struct, math
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds, tex
from leynos2_sprites import ramof, objects
st = sys.argv[1]; OUT = sys.argv[3] if len(sys.argv) > 3 else None; b0 = open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read(); e = Sat(); e.run(2)
rec = int(os.environ['REC'], 16) if 'REC' in os.environ else None   # 砲身の絵の記録（物の ＋0x28）を書きかえて見る時（添え値 0 は 60A7450）
for N in map(int, sys.argv[2].split(',')):
    e.load(b0); O = 0x06018824 + 120 * N
    for f in range(41):
        r0 = ramof(e.save()) if f == 0 else r0; H = 0x100000; L = lambda r, a: struct.unpack('>i', r[H + a:H + a + 4])[0]
        X, Y = 0x4000 + (90 << 4), 0x4000 - (50 << 4)
        for k, v in ((0x20, X), (0x22, Y)): e.poke8(O + k, v >> 8 & 255); e.poke8(O + k + 1, v & 255)
        for k in range(4 if rec else 0): e.poke8(O + 0x28 + k, rec >> 24 - 8 * k & 255)
        e.step([])
        if f not in (8, 40): continue
        b = e.save(); ram = ramof(b); z = struct.unpack('>H', ram[H + 0x18A14:H + 0x18A16])[0] / 256; c0 = [L(ram, 0x18960 + 0x9C) / 16 + 1024 - L(ram, 0x2F954) / 16, L(ram, 0x18960 + 0xA0) / 16 + 1024 - L(ram, 0x2F958) / 16]; v1, _, cr = parse(b)
        for n, h, rx, ry in objects(ram, 6):
            if n != N: continue
            sx, sy = 160 + z * (c0[0] + rx), 112 + z * (c0[1] + ry); print('物', N, '添え値', e.peek16(O + 8), 'f', f, '画面', round(sx), round(sy), '処理 %X' % h, '絵の記録 %X%04X' % (e.peek16(O + 0x28), e.peek16(O + 0x2A)))
            for c in cmds(v1):
                if c['cmd'] != 2 or c['colr'] in (0x1C0, 0x100, 0x41F0) or 0x2000 <= c['colr'] < 0x2400: continue
                x = [p[0] for p in c['xy']]; y = [p[1] for p in c['xy']]
                if abs(sum(x) / 4 - sx) < 90 and abs(sum(y) / 4 - sy) < 90:
                    print('   絵 %X %d×%d 色 %X' % (c['src'], c['w'], c['h'], c['colr']), [(round((p - sx) / z), round((q - sy) / z)) for p, q in c['xy']])
                    p, q, t = (c['xy'][i] for i in (0, 1, 3)); u = [(q[i] - p[i]) for i in (0, 1)]; v = [(t[i] - p[i]) for i in (0, 1)]; d = [sx - p[0], sy - p[1]]; print('      物の位置は、絵の左上から (%.1f, %.1f) px（絵の向き %d°）' % ((d[0] * u[0] + d[1] * u[1]) / math.hypot(*u) / z, (d[0] * v[0] + d[1] * v[1]) / math.hypot(*v) / z, round(math.degrees(math.atan2(u[1], u[0])))))
                    if OUT:
                        from PIL import Image; t = tex(v1, cr, c); Image.fromarray(t).save('%s/r19_%X_%dx%d.png' % (OUT, c['src'], c['w'], c['h'])) if t is not None else 0
        if OUT: e.img().save('%s/r19_%s_%d_%d.png' % (OUT, st, N, f))
