"""レイノスの敵を追跡する。引数なしで第 6 面前半の跳躍を lyhop6a_proto.js と同じ形式で出力。
--series で第 6 面中盤の連続跳躍の間隔と高さを測る。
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


series = sys.argv[1:] == ['--series']
if not series and len(sys.argv) not in (1, 4, 5):
    raise SystemExit(__doc__)
events = len(sys.argv) == 1
if series:
    state, handlers, limit = 'st_scene6b', '3060,3148', 900
    jumps = []
elif events:
    state, handlers, limit = 'st_stage6_play', '3060,3148', 1540
else:
    state, handlers, limit = sys.argv[1:4]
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
    if series:
        # 4 回目は残り回数を表示する前に浮遊へ戻り、同じ欄が浮遊時間になる。
        if jumps:
            jumps[-1][2] = min(jumps[-1][2], y)
        if previous and previous[0] == 0x3148 and velocity(enemy + 0x22) < 0:
            if code == 0x3060 or counter < previous[1]:
                jumps.append([f, y, y])
                if len(jumps) == 4:
                    break
        previous = code, counter
    elif events:
        phase = '浮遊' if code == 0x3060 else f'跳躍 残り{counter}'
        if phase != previous:
            print(f - born, phase, '横', x, '縦', y, '横速度', f'{vx:.2f}')
        previous = phase
    elif f % interval == 0:
        vy = velocity(enemy + 0x22)
        print('f', f, f'{code:04X}', '横', x, '縦', y, f'速さ {vx:.2f} {vy:.2f}',
              '＋17', word(enemy + 0x16) & 255, '＋2A', counter, '地面まで', ground_gap(x, y))

if series:
    if len(jumps) != 4:
        raise SystemExit(f'離陸が 4 回に届かない（{len(jumps)} 回）')
    print('離陸 f', *(f for f, _, _ in jumps))
    print('間隔 f', *(b[0] - a[0] for a, b in zip(jumps, jumps[1:])))
    print('高さ px', *(y - peak for _, y, peak in jumps[:-1]))
