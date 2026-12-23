# レイノス2：弾倉の数えが減った f のすべてで弾の物が生まれるか（弾倉の最後の 1 発も出るか。検証 419 章）。使い方：python3 romtools/scratch/verify/l2magbullets.py 武器の番号…
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
for k in map(int, sys.argv[1:]):
    sh, tr, am = W.fire(k, (4, 2), 1100); born = {s[0] for s in sh}; dec = [i for i, (a, b) in enumerate(zip(am, am[1:])) if b[0] < a[0] or b[1] < a[1]]
    print(k, W.N.get(str(k)), '減った回数', len(dec), '弾の生まれた f', len(born), '減って前後 2 f に弾の無い所', [f for f in dec if not born & set(range(f - 2, f + 3))], '弾倉の替わった f', [i for i, (a, b) in enumerate(zip(am, am[1:])) if b[1] < a[1]], flush=True)
