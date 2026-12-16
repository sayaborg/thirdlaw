"""レイノス2：敵の撃った弾を、出た瞬間に撃った物へ結びつけて記録する（解析 52）。
  python3 romtools/leynos2_shots.py <状態ファイル> <フレーム数> [弾の動きの処理(＋04) 16進,…|-] [押し続けるボタン[,…]]
見分け方（実）：敵の弾は物体 113〜299 で、＋04（動きの処理）が `$06035374`・`$06035380` になる（自機の弾・火花は別の処理）。
＋04 がこの値に変わったフレームを「出た」とし、そのときいちばん近い物体 81〜112 を撃った物とする（出た所は撃った物から 40 px ほど以内）。
弾の記録（＋0。$060390EC ＋ 20 × 番号。威力は解析 43 の表）・出た所・はじめの速さ（＋10・＋12）と、撃った物の考える処理（＋0）を書く。
最後に、撃った物（動きの処理 ＋04 で分ける）と記録ごとに、数・速さ・撃った間・そのときの考える処理をまとめる。
自機の耐久力（$060189A8）は毎フレーム 700 に戻す。"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
from collections import defaultdict, Counter
OT = 0x06018824; SAVE = '/home/claude/rom/saturn_save/'
a = sys.argv
e = Sat(); e.run(2); e.load(open(SAVE + a[1], 'rb').read()); e.run(1)
MOVES = {int(x, 16) for x in (a[3] if len(a) > 3 and a[3] != '-' else '06035374,06035380').split(',')}
KEYS = a[4].split(',') if len(a) > 4 else []
L = lambda p: (e.peek16(p) << 16) | e.peek16(p + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
def pos(n): p = OT + 120 * n; return (s16(e.peek16(p + 0x20)) / 16 - 1024, s16(e.peek16(p + 0x22)) / 16 - 1024)
prev = {n: L(OT + 120 * n + 4) for n in range(113, 300)}
last = {}; out = defaultdict(list)
for f in range(int(a[2])):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
    e.step(KEYS)
    for n in range(113, 300):
        p = OT + 120 * n; w = L(p + 4)
        if w in MOVES and prev[n] not in MOVES:
            x, y = pos(n)
            cand = [(math.hypot(x - pos(m)[0], y - pos(m)[1]), m) for m in range(81, 113) if L(OT + 120 * m + 4)]
            d, m = min(cand) if cand else (999, -1)
            vx, vy = s16(e.peek16(p + 0x10)) / 16, s16(e.peek16(p + 0x12)) / 16
            mv = L(OT + 120 * m + 4) if m >= 0 else 0; br = L(OT + 120 * m) if m >= 0 else 0
            rec = L(p)
            print(f, '弾 %08X' % rec, '出た所 (%.0f, %.0f)' % (x, y), '速さ %.2f px/f (%.2f, %.2f)' % (math.hypot(vx, vy), vx, vy),
                  '撃った物 %d 動き %08X 考える %08X 離れ %.0f px' % (m, mv, br, d), flush=True)
            out[(mv, rec)].append((f, math.hypot(vx, vy), br, m))
        prev[n] = w
print('# まとめ（撃った物の動きの処理, 弾の記録）')
for (mv, rec), xs in sorted(out.items()):
    g = [b[0] - a_[0] for a_, b in zip(xs, xs[1:])]
    print('%08X %08X 数 %d 速さ %.2f〜%.2f 間 %s 考える処理 %s 物体 %s' % (mv, rec, len(xs), min(x[1] for x in xs), max(x[1] for x in xs), g[:40],
          dict(Counter('%08X' % x[2] for x in xs)), sorted(set(x[3] for x in xs))))
