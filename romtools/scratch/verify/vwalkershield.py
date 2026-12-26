"""ヴァルケン場面 0 の盾持ち（種類 1A）。自機の弾を置いて盾の端と胴への直撃を調べる。"""
from pathlib import Path
import struct
import sys

sys.path.insert(0, 'romtools')
from emu import Emu, ROM

RAM = 0x7E0000
ME, FOE, SHOT = 0x14CA, 0x1578, 0x112A
X, Y, HP = 0x22, 0x26, 0x0A
emu = Emu('v')


def write(addr, value):
    emu.data.memory.assign(RAM + addr, '<u2', value & 0xFFFF)


def word(ram, addr):
    return struct.unpack_from('<H', ram, addr)[0]


def step(keys=()):
    emu.step(keys)
    return emu.ram()[RAM]


def encounter():
    emu.load(Path('assets/original/romdata/states/st_s0_open.bin').read_bytes())
    mem = step()
    start = None
    for f in range(4100):
        if start is None and word(mem, ME) == 0x8A92:
            start = f
        if start is None:
            mem = step(['START'] if f % 60 < 3 else [])
            continue
        keys = ['RIGHT', 'Y']
        if word(mem, 0x1B7A):
            keys = ['A'] if (f - start) % 14 < 2 else []
        mem = step(keys)
        write(ME + HP, 384)
        if word(mem, FOE + 0x2A) == 0x94F2:
            break
    for _ in range(250):
        mem = step(['RIGHT', 'Y'] if word(mem, FOE + X) > 210 else ['Y'])
        if (word(mem, FOE + 0x2A) == 0x94F2 and word(mem, FOE + X) < 222
                and word(mem, SHOT) == 0x9660):
            return emu.save()
    raise RuntimeError('盾持ちとバルカンの弾を同時に検出できません')


def measure(state, facing):
    # 自機の左右に敵を移し、原作側で向きが切り替わるのを待つ。
    emu.load(state)
    write(FOE + X, 54 if facing == 1 else 180)
    write(FOE + Y, 80)
    for _ in range(4):
        mem = step()
    assert bool(word(mem, FOE + 14) & 0x4000) == (facing == -1)
    assert word(mem, SHOT) == 0x9660
    sample = emu.save()

    def hit(dx, dy):
        emu.load(sample)
        for other in range(SHOT + 0x3A, 0x1286, 0x3A):
            write(other, 0)
        for offset in range(0x18, 0x20, 2):
            write(SHOT + offset, 0)
        write(SHOT + X, word(mem, FOE + X) + facing * dx)
        write(SHOT + Y, word(mem, FOE + Y) + dy)
        after = step()
        damage = word(mem, FOE + HP) - word(after, FOE + HP)
        return damage, word(after, SHOT) == 0

    blocked = [y for y in range(-24, 17) if hit(20, y) == (0, True)]
    assert blocked == list(range(-19, 13)), blocked
    assert hit(0, 0) == (18, True)
    assert hit(-20, 0) == (0, False)
    print('右向き' if facing == 1 else '左向き',
          f'前 20 px で盾が止めた範囲（下が正）{blocked[0]}〜{blocked[-1]} px。防いだときの機体の損傷 0、胴への直撃 18、後ろ 20 px は通過')


if __name__ == '__main__':
    rom = Path(ROM['v']).read_bytes()
    for address in (0x925F, 0x9268):
        print(f'$83:{address:04X} 左・幅・上・高さ', struct.unpack_from('<4h', rom, 0x10000 + address))
    state = encounter()
    for face in (-1, 1):
        measure(state, face)
