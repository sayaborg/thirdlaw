# レイノス2：機体 3 の背中の砲（絵 $24480）と機体 7 の腕の拳（絵 $76A80）の置き場を、描画の命令から読む（検証 480 章）。使い方：python3 romtools/scratch/verify/l2backpart.py
# 置き場は、上半身の絵（$8020）の左上から（倍率 1 の px。画面は 1.25 倍）。8 機とも見て、共通の 6 枚のほかに体に付く絵を並べる
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
COMMON = {0x8760, 0x8B60, 0x8020, 0x8FE0, 0x93E0, 0xE020}; e = Sat(); e.run(2)
for n in range(8):
    e.load(open('/home/claude/rom/saturn_save/l2_body%d_b.st' % n, 'rb').read()); e.run(360); C = [c for c in cmds(parse(e.save())[0]) if c['cmd'] <= 2]; b = next(c['xy'][0] for c in C if c['src'] == 0x8020)
    print(n, [('%X' % c['src'], c['w'], c['h'], '左上', tuple((min(p[i] for p in c['xy']) - b[i]) / 1.25 for i in (0, 1)), '左右を返す' if c['xy'][1][0] < c['xy'][0][0] else '', '描く順 %d' % C.index(c)) for c in C if c['src'] not in COMMON and c['w'] < 60 and c['h'] < 60 and all(100 < p[0] < 215 and 95 < p[1] < 165 for p in c['xy'])])
