# ヴァルケン：敵の枠の物を 1 つずつ自機の位置に重ね、処理（段）ごとに自機の傷を集める（検証 479 章）。弾の枠は毎 f 空にして、弾の傷を混ぜない。
# 使い方：python3 romtools/scratch/verify/vtouchall.py f数 状態…   出力：処理 重ねた f 数 傷の出た回数（大きさ: 回） 場面 初めの状態
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); R = collections.defaultdict(lambda: [0, collections.Counter(), set(), None])
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
    m = bytes(e.ram()[0x7E0000]); H = lambda a: struct.unpack_from('<H', m, a)[0]; S = [b for b in range(0x1578, 0x17BD, 0x3A)]; cur = None; prev = None
    for f in range(int(sys.argv[1])):
        m = bytes(e.ram()[0x7E0000])
        if prev is not None and H(0x14D4) < 250 and H(0x14D4) > 0:
            R[prev][1][250 - H(0x14D4)] += 1; R[prev][3] = R[prev][3] or (st, f)
        for a in (0x14D4, 0x14FE): w(a, 250)
        w(0x196A, 0)
        for b in range(0x1286, 0x14CA - 0x39, 0x3A): w(b, 0)       # 敵の弾の枠
        L = [b for b in S if H(b) >= 0x8000 and m[b + 3] == 0x82]; prev = None
        if L:
            b = L[f // 6 % len(L)]; w(b + 0x22, H(0x14EC)); w(b + 0x26, H(0x14F0)); prev = '%04X' % H(b); q = R[prev]; q[0] += 1; q[2].add(H(0x19D0))
            for c in L:                                             # ほかの敵は離しておく
                if c != b and abs(struct.unpack_from('<h', m, c + 0x22)[0] - H(0x14EC)) < 40: w(c + 0x22, H(0x14EC) + 90)
        e.step((['A'] if f % 16 < 3 else []) if H(0x1B7A) else [])
for h, q in sorted(R.items()):
    if q[1]: print(h, q[0], dict(q[1]), '場面', sorted(q[2]), q[3])
    else: print(h, q[0], '傷なし', '場面', sorted(q[2]))
