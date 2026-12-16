"""レイノス2：状態ファイルの中で動いている物（物体 0〜112）を、動きの処理の番地で選んで毎フレーム記録する（解析 49）。
  python3 romtools/leynos2_watch.py <状態ファイル> <動きの処理(＋04)の番地 16進[,…]> <フレーム数> [保つ: hp|-] [押し続けるボタン[,…]]
記録（標準出力）：考える処理（＋0）が変わった時と 60 フレームおきの、位置（＋20・＋22。1/16 px、0x4000 が画面の基準）・速さ（＋10・＋12）・耐久力（＋1C）。
敵の弾（物体 113〜299 で ＋0 が弾の記録 $060390EC〜 を指す物）が出たら、出た所にいちばん近い記録中の物に結びつけ、記録の番地・出た所・はじめの速さを書く。
最後に、物ごとの まとめ（考える処理の移り変わり・速さの範囲・撃った間）を出す。
「保つ: hp」を渡すと、自機の耐久力（$060189A8）を毎フレーム 700 に戻す（自機がやられて止まらないように）。
押し続けるボタン（例 RIGHT）を渡すと、その間ずっと押す（自機を敵へ近づけるため。解析 50 の 6 章）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
from collections import defaultdict
OT = 0x06018824; SAVE = '/home/claude/rom/saturn_save/'
def main(st, moves, frames, keep=False, keys=()):
    e = Sat(); e.run(2); e.load(open(SAVE + st, 'rb').read()); e.run(1)
    L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
    s16 = lambda v: v - 65536 if v >= 32768 else v
    def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
    prevshot = {}; brain = {}; hist = defaultdict(list); shots = defaultdict(list); speed = defaultdict(list); pos = {}; born = {}; shotv = defaultdict(list)
    for f in range(frames):
        if keep: W16(0x060189A8, 700)
        e.step(list(keys))
        cur = {}
        for n in range(0, 113):   # 任務 5・6 の味方の機体は 81 より前の番号に入る
            a = OT + 120 * n
            if L(a + 4) in moves:
                cur[n] = (L(a), s16(e.peek16(a + 0x20)) / 16 - 1024, s16(e.peek16(a + 0x22)) / 16 - 1024, s16(e.peek16(a + 0x10)) / 16, s16(e.peek16(a + 0x12)) / 16, s16(e.peek16(a + 0x1C)))
        for n, c in cur.items():
            if brain.get(n) != c[0] or f % 60 == 0:
                print(f, 'obj', n, 'brain %08X' % c[0], 'pos %.1f %.1f' % c[1:3], 'v %.3f %.3f' % c[3:5], 'hp', c[5])
                if brain.get(n) != c[0]: hist[n].append((f, '%08X' % c[0]))
                brain[n] = c[0]
            if n in pos: speed[n].append((round(c[1] - pos[n][0], 3), round(c[2] - pos[n][1], 3)))
            pos[n] = c[1:3]
        for n in list(brain):
            if n not in cur: print(f, 'obj', n, 'gone'); brain.pop(n); pos.pop(n, None)
        sh = {}
        for k in range(113, 300):
            b = OT + 120 * k; r = L(b)
            if 0x060390EC <= r < 0x060390EC + 20 * 48 and L(b + 4): sh[k] = (r, s16(e.peek16(b + 0x20)) / 16 - 1024, s16(e.peek16(b + 0x22)) / 16 - 1024)
        for k, v in sh.items():
            if prevshot.get(k, (None,))[0] != v[0] and cur:
                n = min(cur, key=lambda n: (cur[n][1] - v[1]) ** 2 + (cur[n][2] - v[2]) ** 2)
                d = ((cur[n][1] - v[1]) ** 2 + (cur[n][2] - v[2]) ** 2) ** .5
                if d < 64: shots[n].append(f); print(f, 'shot from', n, 'rec %08X' % v[0], 'at %.0f %.0f' % v[1:], 'd %.0f' % d)
        # 弾のはじめの速さ（出た次のフレームの動き）と、弾の命（消えるまでのフレーム数）
        for k, v in sh.items():
            if k in born and born[k][0] == v[0] and born[k][3] is None: born[k][3] = (round(v[1] - born[k][1], 2), round(v[2] - born[k][2], 2))
            if prevshot.get(k, (None,))[0] != v[0]: born[k] = [v[0], v[1], v[2], None, f]
        for k in list(born):
            if k not in sh or sh[k][0] != born[k][0]:
                r = born.pop(k); shotv['%08X' % r[0]].append((r[3], f - r[4]))
        prevshot = sh
    print('# まとめ')
    for r, xs in shotv.items():
        sp = sorted(round((a * a + b * b) ** .5, 2) for (a, b), _ in [x for x in xs if x[0]])
        print('弾', r, '数', len(xs), 'はじめの速さ（px/f）', sp[:3], '…', sp[-3:], '命（f）の範囲', min(x[1] for x in xs), max(x[1] for x in xs))
    for n in sorted(set(hist) | set(shots)):
        sp = speed[n]; mx = max((abs(a) for a, b in sp), default=0); my = max((abs(b) for a, b in sp), default=0)
        g = [b - a for a, b in zip(shots[n], shots[n][1:])]
        print('obj', n, '考える処理の移り変わり', hist[n][:20], '横の速さの最大 %.2f 縦 %.2f' % (mx, my), '撃った', len(shots[n]), '間', g[:30])
if __name__ == '__main__':
    a = sys.argv
    main(a[1], {int(x, 16) for x in a[2].split(',')}, int(a[3]), len(a) > 4 and a[4] == 'hp', a[5].split(',') if len(a) > 5 else ())
