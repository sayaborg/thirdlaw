"""レイノス2 任務1で立ち、左右へ水平に撃つ。足元を原点に右・上が正の px。
--fixed は初期位置を散らす乱数だけをエミュレーターの作業メモリーで 0 に固定する。
"""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--fixed', action='store_true')
args = parser.parse_args()
e = W.e


def px(address):
    return W.s16(e.peek16(address)) / 16


def fire(weapon, direction):
    W.load('l2_m1_play.st')
    e.run(2)
    W.setslot(2, weapon)
    e.run(4)
    if args.fixed:
        # $0602181C の AND #255,R0。乱数を引く回数は維持し、発射位置のずれだけを消す。
        if e.peek16(0x0602181C) != 0xC9FF:
            raise RuntimeError('発射処理が想定と異なる')
        e.poke8(0x0602181D, 0)
    for f in range(16):
        e.step([direction] if f < 3 else [])
    for _ in range(5):
        e.step(['B'])
        for n, (proc, life, x, y) in W.objs().items():
            if not (33 <= n <= 80 and proc == 0x06021AF0):
                continue
            b = W.OT + 120 * n
            if px(b + 18) != 0:
                raise RuntimeError('水平射撃ではない')
            return x - px(0x060189AC), px(0x060189AE) - y, px(b + 16), life
    raise RuntimeError('通常弾が見つからない')


print('武器 向き 横 上 横速度 残り')
for k in (11, 13, 35, 47):
    for side in ('LEFT', 'RIGHT'):
        print(W.N[str(k)], side, *fire(k, side))
