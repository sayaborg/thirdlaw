"""レイノス2 任務3の第1回戦。保存状態から数えて発射したフレームを測る。
--trace は新規の誘導弾について、カメラ移動を除いた座標と速度を出す（右・下が正）。
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('frames', type=int, nargs='?', default=222)
parser.add_argument('key', nargs='?', default='none')
parser.add_argument('--trace', action='store_true')
args = parser.parse_args()
e = W.e
W.load('l2_duel_m3_r1.st')


def px(address):
    return W.s16(e.peek16(address)) / 16


def camera(address):
    return (W.s16(e.peek16(address)) * 65536 + e.peek16(address + 2)) / 16 - 1024


def missiles():
    return {n for n, (p, *_) in W.objs().items() if 113 <= n <= 127 and p == 0x06036528}


prev = missiles()
active = set()
count = 0
if args.trace:
    print('f slot x y vx vy turn targetX targetY')
else:
    # $060A01C8。出現時に型と難易度で引いた値を相手が保持する。
    foe = W.OT + 120 * 112 - 36
    kind = e.peek8(foe + 2)
    table = 0x06039DF2 + kind * 48 + 36
    print('型', kind, '誘導の待ち', e.peek8(foe + 3), '難易度1〜5の表',
          [W.s16(e.peek16(table + 2 * level)) for level in range(1, 6)])
for f in range(1, args.frames + 1):
    e.step([args.key] if args.key != 'none' and f > 150 else [])
    cur = missiles()
    born = cur - prev
    count += len(born)
    active = (active & cur) | born
    prev = cur
    if args.trace:
        dx, dy = camera(0x060189FC), camera(0x06018A00)
        for n in sorted(active):
            b = W.OT + 120 * n
            print(f, n, px(b + 32) + dx, px(b + 34) + dy, px(b + 16), px(b + 18),
                  W.s16(e.peek16(b - 36 + 18)), px(0x060189AC) + dx, px(0x060189AE) + dy)
    elif born:
        print('f', f, '新しい誘導弾の枠', sorted(born))
if not args.trace:
    print('誘導弾', count)
