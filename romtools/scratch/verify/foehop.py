"""敵の離陸から着地までの最高到達点と滞空時間を原作で測る。自機は 97 f ごとに 40 f 跳ぶ。

python3 romtools/scratch/verify/foehop.py v 3200 st_sc14_play
python3 romtools/scratch/verify/foehop.py l 2800 st_scene6c
"""
import argparse
import struct
import sys
from collections import defaultdict
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))


def valken(e):
    ram = e.ram()[0x7E0000]
    def read(fmt, a):
        return struct.unpack_from('<' + fmt, ram, a)[0]
    scroll = read('h', 0x19CE)
    for a in range(0x1578, 0x17BC, 0x3A):
        if read('H', a):
            kind = f"組 {read('H', a + 0x2A):04X}"
            yield a, kind, read('h', a + 0x26) + scroll, read('i', a + 0x1C) / 65536, ''


def leynos(e):
    from leynos_watch import mem, w16, s16, s32
    ram = mem(e)
    scroll = s16(w16(ram, 0xF098))
    for a in range(0xB05C, 0xB710, 0x2C):
        code = w16(ram, a)
        if code:
            kind = f'種類 {int(ram[a + 0x15])}'
            yield a, kind, s32(ram, a + 8) + scroll, s32(ram, a + 0x22), f'{code:X}'


def jumps(frames):
    previous, airborne = {}, {}
    for f, rows in enumerate(frames):
        current = {}
        for slot, kind, y, vy, code in rows:
            current[slot] = kind, vy
            if slot not in previous or previous[slot][0] != kind:
                airborne.pop(slot, None)
                continue
            last_vy = previous[slot][1]
            launch = vy < -1.5 and last_vy > -0.6
            if slot in airborne:
                start, y0, peak, initial, handler = airborne[slot]
                # 地図の縦座標は下向きが正。空中で何度噴き直しても、最高点までの差だけを測る。
                peak = min(peak, y)
                if launch or (abs(vy) < 0.05 and last_vy > 1):
                    yield (kind, handler), (round(y0 - peak), f - start, round(initial, 2))
                    del airborne[slot]
                else:
                    airborne[slot] = start, y0, peak, initial, handler
            if launch:  # 着地と同時に跳び直す場合も別の跳躍として記録する。
                airborne[slot] = f, y, y, vy, code
        for slot in previous.keys() - current.keys():
            airborne.pop(slot, None)
        previous = current


def sample(e, game, count):
    for f in range(count):
        keys = ['B'] if f % 97 < 40 else []
        if game == 'v':
            e.data.memory.assign(0x7E14D4, '<u2', 256)
            if f % 40 < 3:
                keys.append('A')
        else:
            e.data.memory.assign(0xFFB044, '|u1', 16)
        e.step(keys)
        yield valken(e) if game == 'v' else leynos(e)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('game', choices=['v', 'l'])
    parser.add_argument('frames', type=int)
    parser.add_argument('states', nargs='+')
    args = parser.parse_args()
    states = TOOLS.parent / 'assets/original/romdata/states'
    if args.game == 'v':
        from emu import Emu
        e = Emu('v')
    else:
        from leynos_watch import emu
        e = emu()
        states /= 'leynos'
    result = defaultdict(list)
    for name in args.states:
        e.load((states / (name + '.bin')).read_bytes())
        for key, data in jumps(sample(e, args.game, args.frames)):
            result[key].append((*data, name))
    for (kind, code), values in sorted(result.items()):
        heights, durations, speeds, sources = [sorted(set(col)) for col in zip(*values)]
        print(kind, code, '回', len(values), '高さ px', heights, '長さ f', durations[:12],
              '離れた速さ', speeds, '状態', sources)


if __name__ == '__main__':
    main()
