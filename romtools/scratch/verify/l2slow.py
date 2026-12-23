# レイノス2：状態ごとに、任務の f の数え M（493.1）が 1 f に進む数を測る（検証 494 章）。1 なら処理落ちなし、0.5 なら 2 f に 1 拍。— は会話などで止まっている状態。使い方：python3 l2slow.py 状態の名前 …
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from saturn_emu import Sat
from leynos2_sprites import ramof
for st in sys.argv[1:]:
    e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); W = []
    for f in range(241):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])   # 自機の耐久を満たんに保つ
        if f % 40 == 0: W.append(np.frombuffer(ramof(e.save())[0x11F000:0x11FF00], '>u2').astype(int))
    d = np.diff(np.array(W), axis=0); ok = ((d >= 0) & (d <= 41)).all(0) & (d.sum(0) >= 60)
    print(st, '1 f に進む数', round(d[:, ok].sum(0).max() / 240, 2) if ok.any() else '—')
