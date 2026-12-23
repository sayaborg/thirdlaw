# レイノス：地図の絵（bg/leynos_s*_fg.png）の色を、実機の画面の色と照らす（検証 409 章）
#  右へ進みながら 100 f おきに画面を撮り、地図の絵の色ごとに、その点の画面の色の多数を数える。色は 8 段（36 きざみ）にそろえて比べる
# 使い方：python3 -W ignore romtools/scratch/verify/lypalcheck.py 面 状態 [フレーム数] [カメラの横,縦（そこへ飛んで行く。無重力の面）]
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
import numpy as np
from PIL import Image
nm, st = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 1500; GO = [int(v) for v in sys.argv[4].split(',')] if len(sys.argv) > 4 else None; e = emu(); e.load(open(D + st + '.bin', 'rb').read())
A = np.array(Image.open('assets/original/bg/leynos_s%s_fg.png' % nm).convert('RGBA')); V = collections.defaultdict(collections.Counter); used = 0
lv = lambda s: s.astype(int) // 32 * 36
for f in range(N):
    e.data.memory.assign(0xFFB044, '|u1', 16); m = mem(e); keys = ['RIGHT'] + (['B'] if f % 110 < 60 else []) + (['A'] if f % 30 < 3 and w16(m, 0xDA1A) else [])
    if GO: keys = ['RIGHT' if w16(m, 0xF096) < GO[0] else 'LEFT', 'DOWN' if w16(m, 0xF098) < GO[1] else 'UP']
    e.step(keys)
    if f % 100 != 99: continue
    m = mem(e); cx, cy = w16(m, 0xF096), w16(m, 0xF098); s = lv(np.array(e.em.get_screen())[16:160, 8:312, :3]); best = None
    for dy in range(-4, 5):
        for dx in range(-6, 7):
            y, x = cy + 16 + dy, cx + 8 + dx
            if y < 0 or x < 0: continue
            q = A[y:y + 144, x:x + 304]
            if q.shape[:2] != s.shape[:2]: continue
            o = q[:, :, 3] > 0
            if o.sum() < 600: continue
            c = (q[:, :, :3][o] // 36).astype(int) @ [64, 8, 1]; t = (s[o] // 36) @ [64, 8, 1]; h = np.bincount(c * 512 + t, minlength=512 * 512).reshape(512, 512); n = h.max(1).sum() / h.sum()   # 色の対応がいちばんそろうずれ
            if best is None or n > best[0]: best = (n, h)
    if best and best[0] > 0.7:
        used += 1
        for a, b in zip(*np.nonzero(best[1])): V[int(a)][int(b)] += int(best[1][a, b])
col = lambda k: (k // 64 * 36, k // 8 % 8 * 36, k % 8 * 36); tot = sum(sum(c.values()) for c in V.values()); bad = 0
for k, c in sorted(V.items(), key=lambda kv: -sum(kv[1].values())):
    b, n = c.most_common(1)[0]; z = sum(c.values())
    if b != k and z > 100: bad += z; print('  ちがう色 絵', col(k), '画面', col(b), '割合 %.2f' % (n / z), '点', z)
print(nm, st, '使った画面', used, '点', tot, '色のちがう点の割合 %.3f' % (bad / max(1, tot)))
