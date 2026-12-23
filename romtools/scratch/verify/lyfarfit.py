# レイノス：奥の面の送り（$8056・$8052）が、試作の表 FAR（tools/make_leynos.py。割合・足す px）の式どおりかを毎 f 比べ、合わない f の範囲と値を出す（検証 410 章）
# 使い方：python3 -W ignore romtools/scratch/verify/lyfarfit.py 場面=状態[,場面=状態…] [フレーム数]
import sys, ast, re; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s16, D
src = open('tools/make_leynos.py').read(); env = {}; exec(re.search(r'^Y4, Y6, Y7 = .*$', src, re.M)[0], env); exec(re.search(r'^FAR = \{.*?\n(?:       .*\n)+', src, re.M)[0], env); FAR = env['FAR']
e = emu(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 900; L = lambda m, a: w16(m, a) << 16 | w16(m, a + 2)
for one in sys.argv[1].split(','):
    k, st = one.split('='); _, kx, x0, ky, y0, *run = FAR[k][k]; e.load(open(D + st + '.bin', 'rb').read()); bad = []; ok = 0
    for f in range(N):
        e.data.memory.assign(0xFFB044, '>i2', 60); m = mem(e); c = w16(m, 0xF096), w16(m, 0xF098); v = s16(w16(m, 0x8056)), s16(w16(m, 0x8052)); auto = w16(m, 0x807E) if run and w16(m, 0x8086) else 0
        p = int((c[0] + x0) * kx) + auto, int((c[1] + y0) * ky); d = abs(v[0] - p[0]), abs(v[1] - p[1])
        if max(d) <= 2: ok += 1
        else: bad.append((f, c, v, p, '%X' % L(m, 0x8000)))
        e.step((['RIGHT'] if f % 600 < 360 else ['LEFT']) + (['B'] if f % 150 < 90 else []) + (['UP'] if f % 300 < 100 else []) + (['A'] if f % 12 < 6 else []))
    print(k, st, '式と合う f %d／%d' % (ok, N), '合わない f の［f, カメラ, 実の送り, 式, 面の処理］', [bad[i] for i in sorted({0, len(bad) // 3, 2 * len(bad) // 3, len(bad) - 1})] if bad else '')
