"""レイノス：原作の敵の動きの統計。lymind_proto.js と同じ列を出して並べる（検証：位置や撃つ数の合計では見えない違いを、種類ごとの時間と位置で見る）。
 使い方：python3 lymind.py 状態 止まる所（画面の送り px。0 ならすぐ立つ、-1 なら右へ進み続ける） 測る f [撃つ=1]
 列：処理の番地の並び・出た数（1000 f あたり）・画面にいた f の中央値・自機との横の差（自機の右が正）の四分位・縦の差（下が正）の四分位・横の速さの絶対値の中央値・上下に動く割合・撃つ数（画面にいた 1000 f あたり）"""
import sys, pathlib, statistics as S; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[2])]
import leynos_watch as L
from leynos_watch import *
st, want, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fire = len(sys.argv) > 4 and sys.argv[4] == '1'
T = [None]; go = bot_right(shoot=fire)
def bot(f, m):
    if T[0] is None and (want == 0 or want > 0 and w16(m, 0xF096) >= want): T[0] = f
    wait = (w16(m, 0x8000), w16(m, 0x8002)) == (1, 0x64B2)   # 通信の文は、ボタンを押すまで面の時計ごと止める：文が出終わったら押す
    return go(f, m) if T[0] is None else (['A'] if (fire or wait) and f % 8 < 4 else [])
R = watch(st, N + (4000 if want > 0 else 0), bot) if want <= 0 else None
if want > 0:   # 着いた f から N だけ
    import types; e = emu(); e.load(open(D + st, 'rb').read()); e.run(1); f = 0
    while f < 9000:
        m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
        if w16(m, 0xF096) >= want: break
        e.step(go(f, m)); f += 1
    open('/tmp/lymind_%d.st' % want, 'wb').write(e.save()); T[0] = 0; R = watch('/tmp/lymind_%d.st' % want, N, bot)
me = {q[0]: (q[2], q[3]) for q in R.me}; cam = R.cam
q3 = lambda a: '/'.join('%d' % round(v) for v in (S.quantiles(a, n=4) if len(a) > 1 else a * 3))
print('立つ所', *['%d,%d' % (q[0], q[1]) for q in [me[max(me)]]])
G = {}
for o in R.objs:
    if o.grp in ('飾り', '自機の弾') or o.slot == 0xB030 or len(o.path) < 2: continue
    b = {}; hs = o.hs + [(o.f1 or N, 0)]
    for i, (f, h) in enumerate(o.hs): b[h] = b.get(h, 0) + hs[i + 1][0] - f
    G.setdefault((o.grp, max(b, key=b.get)), []).append(o)
for (g, h), O in sorted(G.items()):
    dx, dy, v, vy, on = [], [], [], 0, []
    kids = 0
    for o in O:
        n = 0
        for i, p in enumerate(o.path):
            c = cam[p[0]]
            if not (0 <= p[1] - c[0] < 256 + 64 and 0 <= p[2] - c[1] < 176): continue
            n += 1; dx.append(p[1] - me[p[0]][0]); dy.append(p[2] - me[p[0]][1])
            if i: v.append(abs(p[1] - o.path[i - 1][1])); vy += abs(p[2] - o.path[i - 1][2]) > .3
        if n: on.append(n)
        kids += sum(1 for k in o.kids if k.grp in ('AE78', 'B558'))
    if not dx: continue
    print('%-4s %04X 出%5.1f 居る %4d 横 %-14s 縦 %-12s 速 %.2f 上下 %3d%% 撃つ %.1f  hp%d 操%d' % (g, h, 1000 * len(O) / N, S.median(on), q3(dx), q3(dy), S.median(v) if v else 0, 100 * vy / len(dx), 1000 * kids / len(dx), O[0].hp0, O[0].pilot))
