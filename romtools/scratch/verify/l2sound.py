# レイノス2：効果音の頼み（$06004FFC。番号ごとの表 $06005344 の [優先, 口, 0, 番号]、口の枠 $06004DB4＋4×口、並びの行列 $06004DD4）を出来事ごとに数える（検証 401 章）
#  使い方：python3 -W ignore romtools/scratch/verify/l2sound.py [状態 …]
import sys, gzip, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); D = 'assets/original/romdata/states/leynos2/'
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def run(keys, n):
    C = collections.Counter(); F = []
    for f in range(n):
        P16(0x060189A8, 700)
        for c in range(8): P16(0x06004DB4 + 4 * c, 0x28)   # 目じるし（優先のいちばん低い番号。前の 0xFF は優先が最高の行を引き、口がふさがっている間の頼みを落とした。検証 415.3）。頼まれると番号に書きかわる
        q0 = [e.peek16(0x06004DD4 + 2 * i) for i in range(16)]; e.step(keys)
        for c in range(8):
            v = e.peek16(0x06004DB4 + 4 * c)
            if v != 0x28: C['%02X' % v] += 1; F.append('%d:%02X' % (f, v))
        for i in range(16):
            v = e.peek16(0x06004DD4 + 2 * i)
            if v and v != q0[i]: C['行列%02X' % v] += 1
    return dict(C), ' '.join(F[:12])
SC = [('何もしない', [], 60), ('撃つ B', ['B'], 40), ('跳ぶ A', ['A'], 6), ('着地まで', [], 90), ('噴く A', ['A'], 60), ('着地まで 2', [], 120), ('歩く', ['RIGHT'], 60), ('しゃがむ', ['DOWN'], 30)] + [x for i in range(5) for x in (('切りかえ C', ['C'], 2), ('撃つ B', ['B'], 60))]
for st in sys.argv[1:] or ('l2_begin_m1',):
    e.load(gzip.open(D + st + '.st.gz').read()); e.run(1); print(st); run([], 60)
    for n, k, N in SC: print('  %s：' % n, *run(k, N))
