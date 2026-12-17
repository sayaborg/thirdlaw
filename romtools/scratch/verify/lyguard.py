"""検証 147：レイノス 6c の最後の番人（処理 $3620）の位置（＋8 縦・＋C 横、地図の座標）と、出した弾 $6E80 の出た位置を並べる（実）。
  python3 lyguard.py 状態 f数"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, s32, D, SLOTS
e = emu(); e.load(open(D + sys.argv[1], 'rb').read()); e.run(1)
seen = set()
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step([])
    m = mem(e); cam = (w16(m, 0xF096), w16(m, 0xF098))
    for a in SLOTS:
        h = w16(m, a)
        if h == 0x3620 and f % 200 == 0: print(f, '番人 枠 %X' % a, '横', s32(m, a + 0xC) + cam[0], '縦', s32(m, a + 8) + cam[1])
        if h == 0x6E80 and a not in seen: seen.add(a); print(f, '弾 枠 %X' % a, '横', s32(m, a + 0xC) + cam[0], '縦', s32(m, a + 8) + cam[1])
        if h != 0x6E80: seen.discard(a)
