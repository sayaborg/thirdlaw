# 特殊武器の爆発の傷を測る：python romtools/scratch/verify/ghblast.py <武器の番号（SPECIAL の並び。5 グレネード、10 地雷）> <段 1〜5>。
#  爆発（絵の枠 $02C0 から 0x30 おきで、係 $C1:A1C7）の広さと 1 回の傷を読み、爆発を自機の上へ動かして、自機の耐久の減り方を見る
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
kind, lv = int(sys.argv[1]), int(sys.argv[2])
g = H.Game(); e = g.e; g.special(0, only=kind, lv=lv - 1)(0)
at = None; hp = None; power = None
for f in range(600):
    e.step(['A'] if f < 3 else []); w = e.ram()[WRAM]
    if u(w, 0xA00) and u(w, 0xA24): power = u(w, 0xA24), u(w, 0xA02)
    b = next((a for a in range(0x2C0, 0x2C0 + 0x18 * 0x30, 0x30) if u(w, a) == 0xA1C7), None)
    if b and at is None:
        at = f; hp = u(w, 0xE24); print(H.SPECIAL[kind], lv, '弾の威力・＋02', power, '爆発 f', f, '1 回の傷', u(w, b + 0x24), '箱（左・幅・上・高さ）', two(w, b + 0x27), two(w, b + 0x29), two(w, b + 0x2B), two(w, b + 0x2D), '自機の耐久', hp)
    if at is not None:
        if b:
            for q in (0x16, 0x1A): e.data.memory.assign(0x7E0000 + b + q, '<u2', u(w, 0xE00 + q) - (16 if q == 0x1A else 0))
        if u(w, 0xE24) != hp: print('  爆発から', f - at, 'f：', hp, '→', u(w, 0xE24)); hp = u(w, 0xE24)
        if f > at + 60: break
