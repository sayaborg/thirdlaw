# レイノス：番人が倒れる間の爆発（$7834）で自機がどれだけ減るかを測る（検証 323 章）
# 使い方：python3 romtools/scratch/verify/lybossblast.py 状態 番人の処理(16進) [自機との横の差]。番人を枠の中から見つけて耐久を −1 にし、自機を番人の横へ寄せたまま 300 f 見る
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
s16 = lambda v: v - 65536 if v > 32767 else v
e = emu(); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); e.run(1); H = int(sys.argv[2], 16); dx = int(sys.argv[3]) if len(sys.argv) > 3 else None
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
m = mem(e); EN = [(x, '%04X' % w16(m, x), int(m[x + 0x14]), s16(w16(m, x + 0xC)), s16(w16(m, x + 8))) for x in range(0xB3A0, 0xB558, 0x2C) if w16(m, x)]; print('敵', EN, '自機', s16(w16(m, 0xB03C)), s16(w16(m, 0xB038)), int(m[0xB044]))
b = [x[0] for x in EN if int(x[1], 16) == H]
if b:
    b = b[0]; byte(b + 0x14, 0xFF); byte(0xB044, 100); hp = 100; tot = 0; n = set(); prev = set()
    for f in range(300):
        if dx is not None and w16(m, b): put(0xB03C, s16(w16(m, b + 0xC)) + dx); put(0xB038, w16(m, b + 8))
        e.step([]); m = mem(e); cur = {x for x in range(0xA950, 0xB030, 0x2C) if w16(m, x) in (0x7A30, 0x7A24, 0x7992, 0x796C)}; tot += len(cur - prev); prev = cur; v = int(m[0xB044]); 
        if v < hp: print('f%d −%d' % (f, hp - v), end=' ')
        hp = v
    print('\n爆発の数', tot, '残り', hp, '番人の処理', '%04X' % w16(m, b))
