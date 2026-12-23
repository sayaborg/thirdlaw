# レイノス2：敵の枠（81〜112）の物が、弾の当たらない段（撃たれる箱 ＋76 が空・無い、または 傷を受けない印 ＋0D のビット 7）に居る処理を集める（検証 478 章）。
# 使い方：python3 romtools/scratch/verify/l2emptybox.py f数 組 組の数   出力：任務のプログラム（状態の名前の頭） 処理 空 印 ふつう（どれも 5 f ごとの数） 耐久の最大 状態
import sys, glob, os, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); P = e.peek16; L = lambda a: P(a) << 16 | P(a + 2); n, i, k = map(int, sys.argv[1:4]); KEY = (['RIGHT', 'B'], ['RIGHT'], ['RIGHT', 'B'], ['LEFT'])
R = collections.defaultdict(lambda: [0, 0, 0, 0, set(), None])
for s in sorted(glob.glob('/home/claude/rom/saturn_save/*.st'))[i::k]:
    try: e.load(open(s, 'rb').read())
    except Exception: continue
    nm = os.path.basename(s)[:-3]
    for f in range(0, n, 5):
        for o in range(81, 113):
            b = 0x06018824 + 120 * o; h = L(b + 4)
            if not 0x06000000 <= h < 0x06100000: continue
            bp = L(b + 76); emp = not 0x06000000 <= bp < 0x06100000 or P(bp) == 0xFFFF; inv = P(b + 0x0C) >> 7 & 1; hp = P(b + 0x1C)
            q = R[(L(b), h)]; q[0 if emp else 1 if inv else 2] += 1; q[3] = max(q[3], hp if hp < 32768 else 0); q[4].add(nm)
            if emp or inv: q[5] = q[5] or (nm, o, f, hp)
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.run(5, KEY[f // 5 % 4])
for (a, h), q in sorted(R.items()): print('%08X %08X 空 %d 印 %d ふつう %d 耐久 %d' % (a, h, *q[:4]), sorted(q[4])[:3], q[5])
