# 検証 293：自機の武器から出る地面の火（$06036D10 → 火 $06036A84・広がる物 $06036D70）をどの武器が出すか（実。試作 l2scene 296 行の【未】）
#  leynos2_weapon_fire.py と同じく、武器の枠 2 番（B）に表の行を書き、B を 2 f に 1 回押して 600 f。新しく出た物（枠 4〜299。爆発などは 160 より後ろの枠にも入る：257 章）の処理を数える
#  python3 l2npm.py 状態 番号 ...
import sys, os, collections
sys.path.insert(0, '/home/user/thirdlaw/romtools')
import leynos2_weapon_fire as W
e = W.e; OT = 0x06018824
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
FIRE = {0x06036D10: '地面の火の始め', 0x06036A84: '火（爆発の種類）', 0x06036D70: '広がる物', 0x06036C04: '爆発の段'}
KEYS = os.environ.get('KEYS', '').split('+') if os.environ.get('KEYS') else []   # 押し続けるほかのボタン（例 KEYS=DOWN）
for k in map(int, sys.argv[2:]):
    W.load(sys.argv[1]); e.run(2); W.setslot(2, k); e.run(10)
    prev = {n: L(OT + 120 * n + 4) for n in range(4, 300)}; c = collections.Counter(); first = {}
    for f in range(600):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step((['B'] if f % 2 == 0 else []) + KEYS)
        for n in range(4, 300):
            h = L(OT + 120 * n + 4)
            if h and h != prev[n]: c[h] += 1; first.setdefault(h, f)
            prev[n] = h
    print(k, W.N.get(str(k)), '火:', {FIRE[h]: (c[h], first[h]) for h in FIRE if c[h]}, 'ほか:', [('%08X' % h, v) for h, v in c.most_common(4)])
