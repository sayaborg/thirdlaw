# レイノス2 の自機の噴射の熱を毎フレーム読む（検証 301 章）。
# 使い方：python3 romtools/scratch/verify/l2boostheat.py 状態.st 場合 [フレーム数] [間隔]
#   場合：hold＝跳んで噴射し続ける、tap＝熱い間に押し直す、fall＝落ちはじめてから噴く、dash＝ダッシュ
# 熱は gbr＋178（語）、状態は gbr＋176（0 冷えている・1 空中で離した・2 噴射中・3 過熱）。止まり（会話）の印 $06018A58 も出す。
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
e = W.e
PAD = {
    'hold': lambda f: ['A'] if f < 8 or f > 14 else [],
    'tap': lambda f: ['A'] if f < 8 or 14 < f < 200 or (f > 200 and f % 60 < 30) else [],
    'fall': lambda f: ['A'] if f < 8 or f > 65 else [],
    'dash': lambda f: ['R2', 'RIGHT'],
}
st, case = sys.argv[1], sys.argv[2]
n = int(sys.argv[3]) if len(sys.argv) > 3 else 420
k = int(sys.argv[4]) if len(sys.argv) > 4 else 20
W.load(st); e.run(2)
print('毎フレームの冷め方（状態 0〜3）', [W.s16(e.peek16(0x060252C4 + 2 * i)) for i in range(4)],
      ' 熱の増え方：ふつう', e.peek16(0x060252DA), ' 速く落ちている間', e.peek16(0x060252DA + 24))
old = None
for f in range(n):
    e.step(PAD[case](f)); b = e.save(); s = E.gb(b, 176)
    if s != old or f % k == 0:
        print(f, '状態', s, '熱', E.gb(b, 178) << 8 | E.gb(b, 179), '横', W.s16(e.peek16(0x0601899C)), '縦', W.s16(e.peek16(0x0601899E)), '止まり', e.peek16(0x06018A58) & 1)
    old = s
