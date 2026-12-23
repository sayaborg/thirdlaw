# 任務 6 の終わり：艦の腕 3 本（物体 109〜111）の絵がどれか（検証 482 章）。状態 l2_m6_lastroom の描く命令から、腕の色の組の大きい絵を拾い、物体の位置とのずれを出す。使い方：python3 l2armpic.py [絵を置く所]
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds, tex
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m6_lastroom.st', 'rb').read()); OT = 0x06018824
for _ in range(3): e.step([])
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s32 = lambda v: v - (1 << 32) if v >> 31 else v
cam = [s32(L(0x0602F954)) / 256, s32(L(0x0602F958)) / 256]; print('中心', cam)
for n in range(109, 113):
    o = OT + 120 * n; print(n, '処理 %X' % L(o + 4), '語', ['%X' % L(o + k) for k in range(8, 64, 4)])
v1, _, cr = parse(e.save())
for c in cmds(v1):
    if c['cmd'] == 2 and c['w'] * c['h'] > 4000:
        x = [p[0] for p in c['xy']]; y = [p[1] for p in c['xy']]; print('絵 %d×%d 色 %X 返し %d 画面の四角 %s 中心から %s' % (c['w'], c['h'], c['colr'], c['flip'], (min(x), min(y), max(x) + 1, max(y) + 1), ((sum(x) / 4 + .5 - 160) / 1.25, (sum(y) / 4 + .5 - 112) / 1.25)))
        if len(sys.argv) > 1 and c['colr'] >= 0x2400:
            from PIL import Image; t = tex(v1, cr, c)
            if t is not None: Image.fromarray(t).save('%s/arm_%dx%d.png' % (sys.argv[1], c['w'], c['h']))
# 絵のまん中 − 物の位置（px。右・下が＋）。式は romtools/leynos2_origin.py と同じ（物の位置 ＝ 自機の位置 ＋ 相対）
from leynos2_sprites import ramof, objects
import struct
ram = ramof(e.save()); H = 0x100000; Lr = lambda a: struct.unpack('>i', ram[H + a:H + a + 4])[0]; z = struct.unpack('>H', ram[H + 0x18A14:H + 0x18A16])[0] / 256
px, py = Lr(0x18960 + 0x9C) / 16 + 1024, Lr(0x18960 + 0xA0) / 16 + 1024; cx, cy = Lr(0x2F954) / 16, Lr(0x2F958) / 16; B = {(c['w'], c['h']): c for c in cmds(v1) if c['cmd'] == 2}; print('倍率', z)
for n, h, rx, ry in objects(ram, 6):
    if n in (109, 110, 111, 112):
        sx, sy = 160 + z * (px + rx - cx), 112 + z * (py + ry - cy); print(n, '画面', round(sx), round(sy), '地図', round(px + rx), round(py + ry), {k: (round(((min(p[0] for p in B[k]['xy']) + max(p[0] for p in B[k]['xy']) + 1) / 2 - sx) / z, 1), round(((min(p[1] for p in B[k]['xy']) + max(p[1] for p in B[k]['xy']) + 1) / 2 - sy) / z, 1)) for k in ((80, 208), (240, 156), (224, 30))})
