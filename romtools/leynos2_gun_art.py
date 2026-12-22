"""レイノス2：物 1 つの絵を、スプライトの命令 1 つからそのまま取り出す（拡大も回しもしていない元の絵。回して描かれる砲台など）。
  python3 romtools/leynos2_gun_art.py <任務> <始めの番地(16 進)> <終わりの番地(16 進)> <状態の名前> [送る f]
物の表（$06018824＋120×n）の処理の番地が範囲に入る物を 1 つ選び、画面の位置（自機の絵の中心＝自機からの相対位置 0）にいちばん近い命令の絵を、
assets/original/sprites/leynos2/m<任務>_boss_<番地>.png に置く（名前の boss は「物の表の番地で選んだ絵」の意味。leynos2_boss_art.py と同じ）。"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, tex
from leynos2_sprites import quads
OT = 0x06018824; P = OT + 360; m, a0, a1, st = int(sys.argv[1]), int(sys.argv[2], 16), int(sys.argv[3], 16), sys.argv[4]
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read()); e.run(1)
for _ in range(60):   # 止めの会話を START で送る
    if not e.peek16(0x06018A58) & 0x200: break
    for k in range(20): e.step(['START'] if k < 10 else [])
for _ in range(int(sys.argv[5]) if len(sys.argv) > 5 else 30): e.step([])
s16 = lambda v: v - 65536 if v & 32768 else v
at = [tuple((s16(e.peek16(OT + 120 * n + k)) - s16(e.peek16(P + k))) / 16 for k in (0x20, 0x22)) for n in range(4, 254) if a0 <= (e.peek16(OT + 120 * n + 4) << 16 | e.peek16(OT + 120 * n + 6)) < a1]
v1, v2, cr = parse(e.save()); q = [(c, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2) for c, _, b in quads(v1)]
# 画面の中の自機の点：物の位置どうしの差と、同じ絵の命令どうしの差がいちばん多く合う所（倍率 1 の時だけ使える）
best = max(((sum(any(abs(x + ax - cx) < 1.5 and abs(y + ay - cy) < 1.5 and k['src'] == c['src'] for k, cx, cy in q) for ax, ay in at), -abs(x - 160) - abs(y - 150)), c['addr']) for c, X, Y in q for ax0, ay0 in at for x, y in [(X - ax0, Y - ay0)])
c = next(k for k, _, _ in q if k['addr'] == best[1]); print('物', len(at), '合った数', best[0][0], '命令', hex(c['src']), c['w'], c['h'])
im = Image.fromarray(tex(v1, cr, dict(c, flip=0, colr=c['colr'] & 0x7FF)), 'RGBA'); name = 'm%d_boss_%07X' % (m, a0); d = 'assets/original/sprites/leynos2/'; im.save(d + name + '.png')
ix = json.load(open(d + 'index.json')); ix[name] = dict(size=im.size, parts=1, scale=1, seen=len(at), votes={}, state=st); json.dump(ix, open(d + 'index.json', 'w'), indent=1); print(name, im.size)
