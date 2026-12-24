"""検証 585：試作が 2 つ以上の面で使う絵の色が、その面の実機の色の組（16 色）に入っているかを調べる。絵の一覧は /tmp/imu_作品_面.json（gameleak_page.js の r.im を書き出した物）。
面ごとに、その面の状態を動かしながら色の組を集め、絵の点のうち「どれか 1 つの組だけで足りる」割合の最大を出す。 python3 palshare.py v|l|l2"""
import sys, glob, os, json, io, base64, re, collections, gzip; sys.path[:0] = ['romtools', 'romtools/scratch/verify']; G = sys.argv[1]; sys.argv = ['x']
import numpy as np
from PIL import Image
from multiprocessing import Pool
D = 'assets/original/romdata/states/'; SH = 5 if G == 'l' else 3
key = lambda r, g, b: (int(r) >> SH) << 10 | (int(g) >> SH) << 5 | int(b) >> SH
def jobV(fs):
    from emu import Emu
    import snesgfx as S
    e = Emu('v'); R = collections.defaultdict(set)
    for f in fs:
        try: e.load(open(f, 'rb').read())
        except Exception: continue
        for i in range(8):
            for k in range(25): e.step(['START'] if k < 3 and i < 3 else ['RIGHT'] if k > 12 else [])
            P = S.parse2(e.save()); m = P['ram']; sc = m[0x19D0]; c = P['cg']
            if m[0x14D4] == 0 and m[0x14D5] == 0: continue
            for p in range(16): R[str(sc)].add(frozenset((v & 31) << 10 | (v >> 5 & 31) << 5 | v >> 10 & 31 for v in c[p * 16 + 1:p * 16 + 16]))
    return dict(R)
SL = {0xEA42: '1', 0xEA4A: '2', 0xEA56: '3', 0xEA92: '4a', 0xEAB2: '4b', 0xEAC2: '4c', 0xEACE: '5', 0xEADA: '6a', 0xEAEA: '6b', 0xEAF6: '6c', 0xEAFE: '7a', 0xEB0E: '7b', 0xEB1A: '8a', 0xEB2A: '8b', 0xEB3A: '8c'}
def jobL(fs):
    from leynos_watch import emu, mem, w16
    e = emu(); R = collections.defaultdict(set)
    for f in fs:
        e.load(open(f, 'rb').read())
        for i in range(30):
            for k in range(20): e.step(['RIGHT', 'B'] if k > 6 else ['START'] if k < 2 and i % 4 == 0 and i < 9 else [])
            m = mem(e); s = SL.get(w16(m, 0x8002)); e.data.memory.assign(0xFFB044, '|u1', 16)
            if s:
                for p in range(4): R[s].add(frozenset((c >> 1 & 7) << 10 | (c >> 5 & 7) << 5 | c >> 9 & 7 for c in (w16(m, 0xF980 + 32 * p + 2 * j) for j in range(1, 16))))
    return dict(R)
def jobL2(fs):
    from leynos2_vdp1 import parse
    R = collections.defaultdict(set)
    for f in fs:
        n = re.search(r'm(\d)', os.path.basename(f)); b = gzip.open(f).read()
        try: v1, _, c = parse(b)
        except Exception: continue
        if n: R[n[1]] |= {frozenset((int(v) & 31) << 10 | (int(v) >> 5 & 31) << 5 | int(v) >> 10 & 31 for v in c[p * 16:p * 16 + 16]) for p in range(len(c) // 16)}
    return dict(R)
if __name__ == '__main__':
    fs = sorted(glob.glob({'v': D + '*.bin', 'l': D + 'leynos/*.bin', 'l2': D + 'leynos2/*.gz'}[G])); T = collections.defaultdict(set)
    with Pool(4) as P:
        for r in P.imap_unordered({'v': jobV, 'l': jobL, 'l2': jobL2}[G], [fs[i::4] for i in range(4)]):
            for k, v in r.items(): T[k] |= v
    print({k: len(v) for k, v in sorted(T.items())}); A = json.load(open('assets/original/art.json')); U = collections.defaultdict(dict)
    for p in glob.glob('/tmp/imu_%s_*.json' % G):
        for n, c in json.load(open(p)).items(): U[n][re.search(r'_([^_]+)\.json', p)[1]] = c
    def cover(n):
        a = np.array(Image.open(io.BytesIO(base64.b64decode(A[n].split(',')[1]))).convert('RGBA')).reshape(-1, 4); a = a[a[:, 3] > 128]; C = collections.Counter(key(*q[:3]) for q in a); t = sum(C.values()) or 1
        return {s: max((sum(c for k, c in C.items() if k in p) / t for p in T.get(s, [])), default=-1) for s in U[n]}
    bad = 0
    for n in sorted(U):
        if n not in A or re.search(r'map|bg|pri_|far|face', n): continue
        c = cover(n); ok = [v for v in c.values() if v >= 0]; lo = len(ok) > 1 and max(ok) - min(ok) > .05 or ok and max(ok) < .9 and G != 'l2'
        if lo: bad += 1; print(n, ' '.join('%s:%.2f' % (s, c[s]) for s in sorted(c, key=lambda s: c[s]))[:200])
    print('絵', len(U), '低い物', bad)
