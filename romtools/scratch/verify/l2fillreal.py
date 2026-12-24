"""検証 553：422 章（欄 $060FB7E7 に 0 を書いて「選んでいない」を作った）を、ボタンだけで作り直す（実）。武器を枠 2（B）に入れ、撃ち続けて減らし、Y を 2 f 押して持ちかえ、枠 2 の弾の戻りを毎 f 見る。比べる物：持ちかえずに放した時。python3 l2fillreal.py 武器の番号… [hold]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e
HOLD = 'hold' in sys.argv   # hold：押し続ける（レーザー・SCREEN）
for k in [int(a) for a in sys.argv[1:] if a.isdigit()]:
    for sw in (0, 1):
        W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(5); full = W.slot(2)[4]; n = 0
        while W.slot(2)[4] > full / 2 and n < 400: e.step(['B'] if HOLD or n % 8 < 6 else []); n += 1
        for f in range(12): e.step([])
        a = W.slot(2)[4]; L = [a]
        for f in range(400):
            e.step(['Y'] if sw and f < 2 else []); L.append(W.slot(2)[4])
        ch = [f for f in range(1, len(L)) if L[f] != L[f - 1]]
        print(k, W.N.get(str(k)), '持ちかえた' if sw else 'そのまま', '選んでいる枠', e.peek8(0x060FB7E7), '満タン', full, '始め', a, '変わった f', ch[:10], '値', [L[f] for f in ch[:10]], '終わり', L[-1], flush=True)
