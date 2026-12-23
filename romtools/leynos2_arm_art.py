"""レイノス2 任務 6 の終わり：艦を離す腕 3 本の絵（検証 482.4。試作 529。実）。状態 l2_m6_lastroom の描く命令から、色の組と大きさで選んで取り出す。
  python3 -W ignore romtools/leynos2_arm_art.py   → assets/original/sprites/leynos2/m6_boss_arm_<a・b・c>.png と index.json の行
  a $060A8448 縦の腕と爪 80×208、b $060A85C4 上の支えから左へのびる横の腕 240×156、c $060A869A 横の鉄骨の橋 224×30"""
import json, os
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds, tex
from leynos2_pack import SAVE
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets/original/sprites/leynos2/')
ARM = {'a': (80, 208), 'b': (240, 156), 'c': (224, 30)}
if __name__ == '__main__':
    e = Sat(); e.run(2); e.load(open(SAVE + 'l2_m6_lastroom.st', 'rb').read()); [e.step([]) for _ in range(3)]; v1, _, cr = parse(e.save()); ix = json.load(open(OUT + 'index.json'))
    ix.pop('m6_boss_arm', None)
    for k, (w, h) in ARM.items():
        c, = [c for c in cmds(v1) if c['cmd'] == 2 and (c['w'], c['h']) == (w, h) and c['colr'] >= 0x2400]; Image.fromarray(tex(v1, cr, c)).save(OUT + 'm6_boss_arm_%s.png' % k)
        ix['m6_boss_arm_' + k] = {'size': [w, h], 'parts': 1, 'scale': 1, 'seen': 1, 'votes': {}, 'state': 'l2_m6_lastroom の描く命令（romtools/leynos2_arm_art.py）、色の組 %X' % c['colr']}
    json.dump(ix, open(OUT + 'index.json', 'w'), ensure_ascii=False, indent=1); print('ok')
