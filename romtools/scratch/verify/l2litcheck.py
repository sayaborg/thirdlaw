"""検証 501：敵の銃口の光（試作 540 の leynos2_foe_light.py）で「光らない」とした記録を、場面ごとに数え直す。
 弾に結びつかなかった光が残っていないか（置き場のずれを 1 つに決めたための見落とし）を見る。使い方：python3 l2litcheck.py [状態 …]（無ければ手元の任務の状態から 60 個）"""
import sys, os, glob; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, R)
from collections import Counter
from multiprocessing import Pool
from leynos2_foe_light import watch
LIT = {2, 3, 12, 15, 18, 37, 38, 42}
def one(s):
    try: return s, watch(s, 300)
    except Exception as x: return s, repr(x)[:60]
if __name__ == '__main__':
    S = sys.argv[1:] or sorted({os.path.basename(p)[:-6] for p in glob.glob(os.path.join(R, '../assets/original/romdata/states/leynos2/**/l2_m*.st.gz'), recursive=True)})
    S = S[::max(1, len(S) // 60)]
    with Pool(4) as p:
        for s, r in p.imap(one, S, 1):
            if isinstance(r, str): print(s, r, flush=True); continue
            Q, F = r; A = [q for q in F if q[1] == 0x70EA0]; C = Counter(q[1] for q in Q); dark = [q for q in Q if q[1] not in LIT]
            # 光った f に、光るはずの記録の弾が 1 つも出ていない（前後 1 f）物を「持ち主なし」とする
            own = {q[0] + d for q in Q if q[1] in LIT for d in (-1, 0, 1, 2)}; orphan = [q for q in A if q[0] not in own]; near = Counter(q[1] for o in orphan for q in dark if o[0] - 1 <= q[0] <= o[0])
            if Q: print(s, '弾', dict(C), '光', len(A), '持ち主なし', len(orphan), '同じ f の暗い記録', dict(near), flush=True)
