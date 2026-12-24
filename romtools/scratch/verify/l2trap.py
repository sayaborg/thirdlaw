"""検証 554：レイノス2 の番地に「自分へ飛ぶ」命令（$AFFE $0009）を書き、その番地を通ると画面の数え（$06018AD0 など）が止まることを使って、どの場面で通るかを見る（実）。
 python3 l2trap.py 番地[,番地…]   場面：始まり・立つ・歩く・跳ぶ・撃つ・持ちかえ・盾・走る・撃たれる・やられる"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W, zlib
e = W.e
def hp(v): e.poke8(0x060189A8, v >> 8); e.poke8(0x060189A9, v & 255)
S = [('読みこんだ所', 'l2_n1', [], 90), ('任務の始まり', 'l2_begin_m1', [], 60), ('立つ', 'l2_m1_play', [], 60), ('歩く', 'l2_m1_play', [(0, 'RIGHT', 60)], 70), ('走る', 'l2_m1_play', [(0, 'RIGHT', 60), (5, 'R2', 50)], 70), ('短く跳ぶ', 'l2_m1_play', [(5, 'A', 3)], 90), ('長く跳ぶ', 'l2_m1_play', [(5, 'A', 40)], 110), ('撃つ', 'l2_m1_play', [(5, 'B', 40)], 60), ('持ちかえ', 'l2_m1_play', [(5, 'Y', 4)], 50), ('誘導弾', 'l2_m1_play', [(5, 'X', 4)], 60), ('盾', 'l2_m1_play', [(5, 'R', 20)], 60), ('上をねらう', 'l2_m1_play', [(5, 'UP', 20)], 50), ('撃たれる', 'l2_m1_enemy', [], 200), ('やられる', 'l2_m1_play', 'dead', 60)]
def go(st, P, n, a):
    W.load(st + '.st')
    if a:
        for i, v in enumerate((0xAF, 0xFE, 0, 9)): e.poke8(a + i, v)
    q = None; still = 0
    for f in range(n):
        if P == 'dead' and f == 5: hp(0)
        e.step([b for t, b, l in P if t <= f < t + l] if P != 'dead' else [])
        r = zlib.crc32(e.ram()[0x100000:0x120000])
        still = still + 1 if r == q else 0; q = r
        if still >= 4: return f - 4
    return None
if __name__ == '__main__':
    A = [int(x, 16) for x in sys.argv[1].split(',')]
    for nm, st, P, n in S:
        b = go(st, P, n, 0)
        if b is not None: print(nm, '（わな無しでも f%d に止まって見える）' % b); continue
        print(nm, ' '.join('%X:%s' % (a, 'f%d' % f if (f := go(st, P, n, a)) is not None else '—') for a in A), flush=True)
