"""レイノス2 の耐久を減らし、入力しないときの回復量を測る。

  l2repairbody.py --steps       全 8 機のフレーム別の回復量（tests/l2_laser.js と比較）
  l2repairbody.py 300 状態…     耐久 4 段階での合計と 1 回の回復量
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat

HP = 0x060189A8
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--steps', action='store_true')
parser.add_argument('frames', type=int, nargs='?', default=32)
parser.add_argument('states', type=Path, nargs='*')
args = parser.parse_args()
states = args.states or [SATURN_SAVE / f'l2_body{i}_b.st' for i in range(8)]
e = Sat()
e.run(2)


def measure(hp):
    e.poke8(HP, hp >> 8)
    e.poke8(HP + 1, hp & 255)
    changes = []
    for _ in range(args.frames):
        e.step([])
        current = e.peek16(HP)
        changes.append(current - hp)
        hp = current
    return changes


for path in states:
    e.load(path.read_bytes())
    e.run(400)
    full = e.peek16(HP)
    print(path.name, '満タン', full, '番号', e.peek8(0x06025535), end=' ')
    if args.steps:
        print(''.join(map(str, measure(full // 40))), flush=True)
    else:
        start = e.save()
        for q in (0.2, 1.5, 3.5, 5.5):
            e.load(start)
            hp = int(full * q / 8)
            delta = measure(hp)
            print(f'{hp}→{hp + sum(delta)}（増減 {sorted(set(delta) - {0})}）', end=' ')
        print(flush=True)
