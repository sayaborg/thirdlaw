# レイノス 5 面目：強い機体が去る間（$5090）に、味方の機体が横切るか（$B108 → $404A）を実機で見る（検証 626 章）。
#  使い方：python3 romtools/scratch/verify/ly5over.py 倒す f（強い機体が出てから） [絵を置く所の頭 [横]]
#  やり方は ly5end.py と同じ（合流の味方に触れさせ、時計 $8076 を 7150 に進める）。
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
kill = int(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else None
at = int(sys.argv[3]) if len(sys.argv) > 3 else None; moved = None   # at：去り始めた時に、強い機体をこの画面の横へ置く（端に居るとすぐ画面の外へ出るため）
e = emu(); e.load(open(D + 'st_stage5_play.bin', 'rb').read()); e.step([])
def put(a, v, n=2):
    for i in range(n): e.data.memory.assign(0xFF0000 + a + i, '|u1', (v >> (8 * (n - 1 - i))) & 255)
print('引数', sys.argv[1:]); met = ace = None; talk = []; seen = {}; go = None; F = 0
for f in range(6000):
    e.step(talk); m = mem(e); put(0xB044, 16, 1)
    talk = [['A'], ['B'], ['C'], ['START']][f // 8 % 4] if w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000 and f % 8 < 4 else []
    if met is None:
        for a in range(0xB05C, 0xB558, 0x2C):
            if w16(m, a) == 0x4298:
                for k in (8, 12): put(a + k, w16(m, 0xB030 + k))
            if w16(m, a) == 0x4332: met = f; break
        continue
    if w16(m, 0x8076) == 40: put(0x8076, 7150)
    for a in range(0xA950, 0xB710, 0x2C):
        h = w16(m, a)
        if h == 0x4FCE and ace is None: ace = (a, f); print('強い機体 f', f)
        if h == 0x5090 and go is None: go = f; print('去り始め f', f, '拍 %d' % (w16(m, 0x804C) & 127))
        if h == 0x5090 and at is not None and moved is None and w16(m, 0x8002) == 0xEACE: moved = f; put(a + 12, at); print('置いた f', f, '横', at, '縦', s16(w16(m, a + 8)), '拍 %d' % (w16(m, 0x804C) & 127))
        if h == 0x404A:
            q = seen.setdefault(a, []); q.append((f, s16(w16(m, a + 12)), s16(w16(m, a + 8))))
            if out and len(q) in (30, 60, 100):
                from PIL import Image; Image.fromarray(e.em.get_screen()).save('%s_%d.png' % (out, len(q)))
    if ace and f - ace[1] == kill: put(ace[0] + 0x14, 255, 1); print('倒す f', f)
    if w16(m, 0xB750): F += 1
    if F == 1: print('成功の旗 f', f)
    if F > 200: break
for a, q in seen.items(): print('横切る機体 枠 %04X：f %d〜%d、画面 %s → %s、見えた f %d' % (a, q[0][0], q[-1][0], q[0][1:], q[-1][1:], len(q)))
print('おわり f', f, '横切った数', len(seen))
