"""検証 205：試合の相手 1〜5 人目の状態で、誘導弾（動き $06036528）と敵の弾（＋04 が $06035374・$06035380）が新しく出た f を数える（実）。
  203 章で 1 人目の誘導弾が「撃たない」と見落とされていたので、ほかの相手も同じ見方で数え直す。自機の耐久は毎 f 700 に戻す。環境変数 WALK を置くと自機を 90 f ごとに左右へ歩かせる。
  検証 222：敵の弾の記録（物体 ＋0）ごとの数も書く。
  python3 l2duelmsl.py f数 状態…"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
for st in sys.argv[2:]:
    e.load(open(SAVE + st, 'rb').read()); e.run(1)
    while e.peek16(0x06018A58) & 0x200:   # 〔訂正 検証 222〕試合 2〜5 人目の状態は一時停止のまま保存されている。START で解く（前は解かずに数えていた）
        for _ in range(10): e.step(['START'])
        for _ in range(10): e.step([])
    pm, pb = set(), set(); fm, fb = [], []; rec = {}
    for f in range(int(sys.argv[1])):
        e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
        e.step(([] if os.environ.get("WALK") is None else (['LEFT'] if (f // 90) % 2 else ['RIGHT'])))
        cm = {k for k in range(300) if 0x06036528 in (L(OT + 120 * k), L(OT + 120 * k + 4))}
        cb = {k for k in range(300) if L(OT + 120 * k + 4) in (0x06035374, 0x06035380)}
        if cm - pm: fm.append(f)
        if cb - pb: fb.append(f)
        for k in cb - pb: r = '%08X' % L(OT + 120 * k); rec[r] = rec.get(r, 0) + 1
        pm, pb = cm, cb
    print(st, '誘導弾', len(fm), fm[:8], '敵の弾', len(fb), fb[:8], '記録', rec)
