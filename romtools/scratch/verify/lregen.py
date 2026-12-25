"""レイノスの耐久回復（$10100）。--shield で SHIELD の有無を同じ状態から比べる。"""
import argparse
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
from emu import Emu

STATES = TOOLS.parent / 'assets/original/romdata/states/leynos'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--shield', action='store_true')
parser.add_argument('states', nargs='*', default=['st_stage4_play.bin'])
args = parser.parse_args()
e = Emu('l')
ram = e.data.memory


def hp():
    # 68k のメモリブロックでは 16 ビット内の上下のバイトが逆順。
    return ram.blocks[0xFF0000][0xB044 ^ 1]


for name in args.states:
    raw = (STATES / name).read_bytes()
    for shield in ([0, 1] if args.shield else [None]):
        e.load(raw)
        if args.shield:
            e.run(8)
            ram.assign(0xFF80A8, '>u2', shield)
        ram.assign(0xFFB044, '|u1', 4)
        changes = []
        for f in range(1, 391 if args.shield else 1501):
            h = hp()
            e.step([])
            if hp() != h:
                changes.append((f, hp() - h))
        print(name, 'SHIELD', shield if args.shield else '保存時の装備', '[フレーム, 増減]', changes[:12])
