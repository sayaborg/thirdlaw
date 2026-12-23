# レイノス2：画面のゆれがあるか。画面の中心 $0602F954（横）・$0602F958（縦）の 1 f ごとの動きの向きが、続けて行き来する（＋−＋−）所を、状態ファイルを走らせて数える（検証 399 章）
#  見るのは画面の中心の値だけ。映像の側（VDP2 の送り）だけをゆらす作りなら見つからない。使い方：python3 -W ignore romtools/scratch/verify/l2shake.py [何個目から] [何個おき] [f 数 400]
import sys, gzip, glob, os; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
i0, st, N = [int(x) for x in (sys.argv[1:] + ['0', '1', '400'][len(sys.argv) - 1:])]
e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s32 = lambda v: v - (1 << 32) if v >> 31 else v
for p in sorted(glob.glob('assets/original/romdata/states/leynos2/*.st.gz'))[i0::st]:
    try: e.load(gzip.open(p).read()); e.run(1)
    except Exception as x: print(os.path.basename(p), '読めない', x); continue
    P = [[], []]
    for f in range(N):
        e.step(['RIGHT'] if f % 120 < 60 else []); [P[k].append(s32(L(0x0602F954 + 4 * k)) / 65536) for k in (0, 1)]
    r = []
    for k in (0, 1):
        d = [b - a for a, b in zip(P[k], P[k][1:])]; run = best = 0; at = 0; big = 0
        for i in range(1, len(d)):
            if d[i] * d[i - 1] < 0: run += 1; 
            else: run = 0
            if run > best: best, at, big = run, i, max(abs(d[i]), abs(d[i - 1]))
        r.append(('横' if k == 0 else '縦', '続けて行き来', best, 'f', at, '大きさ px', round(big, 3)))
    print(os.path.basename(p)[:-6], *r, flush=True)
