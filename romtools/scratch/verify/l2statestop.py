"""検証 346：レイノス2 の状態ファイルごとに、入力なしで 60 f 進めた時に「物が進んでいるか」を見る（実）。
  会話の印 $06018A58 のビット 9、時計 $002FFC4C の進み、生きている物（＋4 が 0 でない）のうち 120 バイトのどこかが変わった数を書く。引数：何番目の組か 組の数"""
import sys, glob, os; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
F = sorted(glob.glob('/home/claude/rom/saturn_save/*.st'))[int(sys.argv[1])::int(sys.argv[2])]
for p in F:
    try: e.load(open(p, 'rb').read())
    except AssertionError: print(os.path.basename(p), '読めない'); continue
    e.run(1); b9 = e.peek16(0x06018A58) >> 9 & 1; c = e.peekL16(0x2FFC4C)
    live = [k for k in range(4, 112) if L(OT + 120 * k + 4)]; dead = [k for k in range(4, 112) if not L(OT + 120 * k + 4) and 0x06090000 < L(OT + 120 * k) < 0x06100000]
    G = lambda k: [L(OT + 120 * k - 36 + i) for i in range(0, 120, 4)]
    A = {k: G(k) for k in live}; e.run(60); mv = sum(G(k) != A[k] for k in live)
    print('%-26s 会話 %d 後 %d 時計 +%d 生 %d 動 %d 死んだ段の残り %d' % (os.path.basename(p)[:-3], b9, e.peek16(0x06018A58) >> 9 & 1, e.peekL16(0x2FFC4C) - c, len(live), mv, len(dead)), flush=True)
