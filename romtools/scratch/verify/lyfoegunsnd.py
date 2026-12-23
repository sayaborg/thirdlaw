# レイノス：自機は撃たずに、敵・味方のふつうの弾（処理 $6ED4）が出た f に、音の口 $8088 へ何番が入ったかを数える（検証 417 章）
#  $8088 は番号＋1。頼みは原作の音の係が取ると 0 に戻るので、弾が出た f とその次の f のどちらかに見えたかを見る。何も書かない（自機の耐久だけ保つ）。口は 4 f に 1 回取られるので、時計の下 2 ビットごとにも数える
#  使い方：python3 -W ignore romtools/scratch/verify/lyfoegunsnd.py 状態…
import sys, collections, struct; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D, SLOTS
e = emu(); side = lambda m, a: ('敵の弾' if m[a + 0x18] else '味方の弾') + (' 横 %.1f' % abs(struct.unpack('>i', m[a + 0x1E:a + 0x22])[0] / 65536) if m[a + 0x18] == 0 else '') 
for st in sys.argv[1:]:
    try: e.load(open(D + st + '.bin', 'rb').read()); e.step([]); p = mem(e)
    except Exception: continue
    C = collections.Counter(); T = []; H = collections.defaultdict(collections.Counter); A = []; R = []
    for f in range(1500):
        e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(['RIGHT'] if f % 200 < 120 else ['LEFT']); m = mem(e); R.append(w16(m, 0x8088)); T.append(w16(m, 0x804C) & 3)
        A.append([side(m, a) for a in SLOTS if w16(m, a) == 0x6ED4 and w16(p, a) != 0x6ED4]); p = m
    for f in range(1, 1498):
        for s in set(A[f]): C[s, '出た f %s' % sorted({'%02X' % (R[g] - 1) for g in (f - 1, f, f + 1) if R[g]})] += 1; H[T[f]]['見えた' if R[f] == 2 else 'ほかの番号' if R[f] else '空'] += 1
    base = collections.Counter('%02X' % (r - 1) if r else '—' for f, r in enumerate(R) if not any(A[max(0, f - 1):f + 2]))
    print(st, dict(C)); print('   弾が出ていない f の口', dict(base.most_common(6))); print('   出た f の時計 $804C & 3 ごとの口', {k: dict(H[k]) for k in sorted(H)}, flush=True)
