# レイノス：物の処理ごとに、たどれる範囲（呼ぶ先と、書きかえる次の段）で地形を引く道具 $19D0 に着くかを拾う（検証 386 章。プ）。lycallscan.py のたどり方を使う。
# 使い方：python3 … [番地 …]（省けば全部の処理）
import sys, io, contextlib
args = sys.argv[1:]; sys.argv = sys.argv[:1]; sys.path[:0] = ['romtools/scratch/verify']
with contextlib.redirect_stdout(io.StringIO()): import lycallscan as L
def reach(h):
    done, q, T = set(), [h], {}
    while q:
        a = q.pop()
        if a in done: continue
        done.add(a); sub, ev = L.walk(a)
        if 0x19D0 in sub: T[a] = sorted(s for s in sub if s != 0x19D0 and s < 0x2000)
        q += [v for k, v, _ in ev if k == '段']
    return T, done
if __name__ == '__main__':
    for h in ([int(a, 16) for a in args] or sorted(L.H)):
        T, d = reach(h); print('$%04X' % h, '見る：' + ' '.join('%X[%s]' % (a, ','.join('%X' % s for s in v)) for a, v in sorted(T.items())) if T else '見ない', '段', len(d))
