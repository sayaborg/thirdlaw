# レイノス2：物の向きの欄 ＋0E（0x100 が立つと左向き）が、自機の側・進む方のどちらに従うかを数える（検証 395 章）。使い方：python3 …
#  状態ごとに 420 f。会話で止まった f（物の表が前の f と同じ）は除く。100 f ごとに、画面の近くの敵を自機の反対の側へ移す（相対の横 ＋20 の符号を返す）
import sys, gzip, glob, os; sys.path[:0] = ['romtools', 'tools']
from multiprocessing import Pool
SD = 'assets/original/romdata/states/leynos2/'
def job(st):
    from saturn_emu import Sat
    from l2kinds import NAME
    m = next((int(st[i + 1]) for i in range(len(st) - 1) if st[i] == 'm' and st[i + 1].isdigit()), 0); K = sorted((int(a, 16), k) for (mm, a), k in NAME.items() if mm == m); C = {}
    def kind(h):
        r = [k for a, k in K if 0 <= h - a < 0xC00]; return r[-1] if r else None
    try: e = Sat(); e.run(2); e.load(gzip.open(SD + st + '.st.gz').read()); e.run(1)
    except Exception as x: return st, m, {}
    old = None; P = {}
    for f in range(420):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(['A'] if f % 40 < 2 else []); T = []
        for n in range(81, 113):
            a = 0x06018824 + 120 * n; h = e.peek16(a + 4) << 16 | e.peek16(a + 6)
            if h >> 16 == 0x060A: T.append((n, h, e.peek16(a + 0x20), e.peek16(a + 0x22), e.peek16(a + 0xE)))
        if T == old: continue
        old = T
        for n, h, x, y, w in T:
            k = kind(h); dx = (x - 0x4000) / 16
            if not k or abs(dx) > 400: P.pop(n, None); continue
            c = C.setdefault(k, [0, 0, 0, 0, 0, 0, 0, 0, 0]); L = w >> 8 & 1; p = P.get(n)
            if f % 100 > 30 and abs(dx) > 8: j = 0 if dx > 0 else 2; c[j] += 1; c[j + 1] += L          # 自機が左・自機が右
            if p and p[0] == k:
                v = dx - p[1]
                if 0 < abs(v) < 20: j = 4 if v < 0 else 6; c[j] += 1; c[j + 1] += L
                c[8] += p[2] != L
            P[n] = (k, dx, L)
            if f % 100 == 0 and f and abs(dx) < 300: a = 0x06018824 + 120 * n; z = 0x8000 - x; e.poke8(a + 0x20, z >> 8 & 255); e.poke8(a + 0x21, z & 255); P.pop(n, None)
    return st, m, C
if __name__ == '__main__':
    L = [os.path.relpath(f, SD)[:-6] for f in sorted(glob.glob(SD + '**/*.st.gz', recursive=True))]; L = [s for s in L if any('m%d' % i in s for i in range(1, 8))]; G = {}
    with Pool(2) as p:
        for st, m, C in p.imap_unordered(job, L):
            for k, c in C.items(): g = G.setdefault((m, k), [0] * 9); G[m, k] = [a + b for a, b in zip(g, c)]
    q = lambda a, b: '%3d%%(%d)' % (100 * b / a, a) if a else '—'
    for (m, k), c in sorted(G.items()): print('任務 %d %-5s 左向きの割合 自機が左 %s 右 %s｜画面で左へ動く %s 右へ %s｜変わった %d' % (m, k, q(c[0], c[1]), q(c[2], c[3]), q(c[4], c[5]), q(c[6], c[7]), c[8]))
