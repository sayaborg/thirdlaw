# レイノス：何も押さない間に、物の座標から毎 f 引く「画面の動いた量」（$B766 横・$B768 縦）と、飾りの枠（$A950〜$ACC0）の物が画面の上を動く速さ（検証 596 章）。使い方：python3 lyflow.py 状態 …
import sys, os, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, s32, D
e = emu(); N = int(os.environ.get("N", 240)); SK = int(os.environ.get("SK", 0))
for s in sys.argv[1:]:
    try: e.em.set_state(open(os.path.join(D, s + '.bin'), 'rb').read())
    except Exception as x: print(s, '読めない', x); continue
    for _ in range(SK): e.step([])
    b, C, old = [0, 0], collections.defaultdict(list), {}
    for f in range(N):
        e.step((['A'] if f % 8 < 4 else []) + (os.environ['K'].split() if 'K' in os.environ else [])); m = mem(e); b[0] += s16(w16(m, 0xB766)); b[1] += s16(w16(m, 0xB768)); new = {}
        for a in range(0xA950, 0xACC0, 0x2C):
            h = w16(m, a)
            if h:
                p = (h, s16(w16(m, a + 12)), s16(w16(m, a + 8)))
                if a in old and old[a][0] == h and abs(p[1] - old[a][1]) < 20 and abs(p[2] - old[a][2]) < 20: C[h].append((p[1] - old[a][1], p[2] - old[a][2]))
                new[a] = p
        old = new
    print('%-20s 画面 横 %.2f 縦 %.2f px/f' % (s, b[0] / N, b[1] / N), ' '.join('%04X:%d(%.1f,%.1f)' % (h, len(l), sum(x[0] for x in l) / len(l), sum(x[1] for x in l) / len(l)) for h, l in sorted(C.items(), key=lambda q: -len(q[1]))[:5]), flush=True)
