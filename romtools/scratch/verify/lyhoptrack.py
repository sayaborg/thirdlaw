"""レイノスの敵を追跡する。引数なしで第 6 面前半の跳躍を lyhop6a_proto.js と同じ形式で出力。
詳細な軌道を表示する場合は lyhoptrack.py 保存状態 処理番号,処理番号… フレーム数 [間隔]。
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from leynos_watch import emu, mem, w16, D
from lygap import solid, s


def word(offset):
    return w16(m, offset) & 0xFFFF


def velocity(offset):
    return s(word(offset)) + word(offset + 2) / 65536


def ground_gap(x, y):
    scroll = word(0xF098)
    for dy in range(0, 256, 16):
        if solid(m, x, y + dy):
            return ((y + scroll + dy) & ~15) + 16 - scroll - y


if len(sys.argv) not in (1, 4, 5):
    raise SystemExit(__doc__)
events = len(sys.argv) == 1
state, handlers, limit = ('st_stage6_play', '3060,3148', '1540') if events else sys.argv[1:4]
codes = {int(h, 16) for h in handlers.split(',')}
interval = int(sys.argv[4]) if len(sys.argv) == 5 else 8
enemy = previous = None
e = emu()
e.load((Path(D) / (state + '.bin')).read_bytes())

for f in range(int(limit)):
    e.data.memory.assign(0xFFB044, '|u1', 16)
    m = mem(e)
    dialogue = word(0xDA1A) | word(0xDA1C)
    e.step(['A'] if dialogue and f % 16 < 3 else [])
    m = mem(e)
    if enemy is None:
        enemy = next((a for a in range(0xB3A0, 0xB558, 0x2C) if word(a) in codes), None)
        if enemy is None:
            continue
        born = f
    code = word(enemy)
    if code not in codes:
        if events:
            print(f - born, '退場')
        else:
            print('f', f, f'処理 {code:04X} で終わり')
        break
    x, y = s(word(enemy + 0xC)), s(word(enemy + 8))
    vx = velocity(enemy + 0x1E)
    counter = word(enemy + 0x2A)
    if events:
        phase = '浮遊' if code == 0x3060 else f'跳躍 残り{counter}'
        if phase != previous:
            print(f - born, phase, '横', x, '縦', y, '横速度', f'{vx:.2f}')
        previous = phase
    elif f % interval == 0:
        vy = velocity(enemy + 0x22)
        print('f', f, f'{code:04X}', '横', x, '縦', y, f'速さ {vx:.2f} {vy:.2f}',
              '＋17', word(enemy + 0x16) & 255, '＋2A', counter, '地面まで', ground_gap(x, y))
