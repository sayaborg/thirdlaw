"""検証 354：レイノスの、ある処理（番地の並び）の物について、出てからの f・画面の位置・速さ・操縦の種類を 32 f おきに、縦の速さが上へ 1.5 px/f 以上変わった f（跳んだ）も出す。 python3 lypadlog.py 状態 処理,… f [自機の縦をここに固定]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, H, F = sys.argv[1], [int(x, 16) for x in sys.argv[2].split(',')], int(sys.argv[3]); PY = int(sys.argv[4]) if len(sys.argv) > 4 else None
e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); T = {}; done = 0
for f in range(F):
    w(0xF0BC, 0x200); w(0xB044, HP); PY is None or w(0xB038, PY); e.step([]); m = mem(e)
    sh = [a for a in range(0xB3A0, 0xB710, 0x2C) if w16(m, a)]
    for a in range(0xB3A0, 0xB710, 0x2C):
        h = w16(m, a)
        if h in H and a not in T: T[a] = [f, [], [], 0.0]
        if a in T:
            t = T[a]
            if h == 0:
                T.pop(a)
                if f - t[0] > 100: print(S, '出た f', t[0], '寿命', f - t[0], '| 32 f おき', ' '.join(t[1][:30]), '| 跳んだ f', t[2][:20]); done += 1
                continue
            vy = s32(m, a + 0x22) if False else (int(w16(m, a + 0x22)) << 16 | int(w16(m, a + 0x24))); vy = (vy - (1 << 32) if vy >> 31 else vy) / 65536
            if vy < t[3] - 1.5: t[2].append('%d:%.2f' % (f - t[0], vy))
            t[3] = vy
            if (f - t[0]) % 32 == 0: t[1].append('%d/%d:%d' % (s32(m, a + 12), s32(m, a + 8), m[a + 0x15]))
for t in T.values(): print(S, '残り 出た f', t[0], '|', ' '.join(t[1][:30]), '| 跳んだ f', t[2][:20])
