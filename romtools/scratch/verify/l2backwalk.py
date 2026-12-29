"""レイノス2：自機の向きを残して後ろへ進む時の速さ [px/f]。ダッシュのボタン（R2）を先に押してから逆を押すと、向きが残る。歩きは必ず振り向く。
  python3 l2backwalk.py [保存状態 …]　省略時は 8 機の l2_body*_b.st。印：自機の欄 $06018994 の下位 1 ビットが向き（1＝左）"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat
s16 = lambda v: v - 65536 if v > 32767 else v
e = Sat(); e.run(2)
for name in sys.argv[1:] or ['l2_body%d_b' % i for i in range(8)]:
    e.load(open(Path(SATURN_SAVE) / (name + '.st'), 'rb').read()); e.run(60); base = e.save(); top = {}
    for nm, pre, k in (('前へダッシュ', 10, ['RIGHT', 'R2']), ('後ろへダッシュ', 10, ['LEFT', 'R2']), ('左へ歩く', 0, ['LEFT'])):
        e.load(base); T = []
        for f in range(pre): e.step(['R2'])
        for f in range(1, 181):
            e.step(k)
            if f in (5, 10, 15, 30, 60, 120, 180): T.append(s16(e.peek16(0x0601899C)) / 256)
        top[nm] = max(map(abs, T)); print(name, nm, *('%.2f' % v for v in T), '左を向く' if e.peek8(0x06018994) & 1 else '右を向く', flush=True)
    print(name, '後ろ／前 %.3f' % (top['後ろへダッシュ'] / top['前へダッシュ']), flush=True)
