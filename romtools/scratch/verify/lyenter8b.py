# レイノス 8b：横 4479 で来る味方（$43A4）と一騎打ちの相手（$51AC）の入り方を実機で見る（検証 448 章）。右を押して進む。位置は画面の px（物の ＋$C 横・＋8 縦）、残りの数えは ＋$2A
import sys, os; sys.path[:0] = ['romtools']
from leynos_watch import Emu, D, mem, w16, SLOTS, s16
e = Emu('l'); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); W = {}; t0 = None; txt = None
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); m = mem(e); talk = (w16(m, 0x8000) << 16 | w16(m, 0x8002)) == 0x10294
    e.step([] if t0 is not None else ['RIGHT'] if f % 8 else ['RIGHT', 'B']); m = mem(e); t = w16(m, 0xDA1A) << 16 | w16(m, 0xDA1C)
    if t0 is None and any(w16(m, a) == 0x43A4 for a in SLOTS): t0 = f; print('味方が出た f', f, 'カメラの横', w16(m, 0xF096), w16(m, 0xF098))
    if t0 is None: txt = t; continue
    if t != txt: print('f', f - t0, '文 %X' % t); txt = t
    for a in SLOTS:
        h = w16(m, a)
        if h in (0x43A4, 0x51AC):
            n = W.get((a, h), 0); W[a, h] = n + 1
            if n % 8 == 0 and n < 200: print('f', f - t0, '%04X 枠 %04X' % (h, a), '画面', s16(w16(m, a + 0xC)), s16(w16(m, a + 8)), '＋2A', s16(w16(m, a + 0x2A)), '耐久', m[a + 0x14], '自機', s16(w16(m, 0xB03C)), s16(w16(m, 0xB038)))
    if f - t0 > 420: break
print('終わり f', f, 'カメラ', w16(m, 0xF096), w16(m, 0xF098))
