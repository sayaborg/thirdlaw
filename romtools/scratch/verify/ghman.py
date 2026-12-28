"""ガンハザード：機体を降りた人の銃の、撃つ間・威力・音・弾数を測る：ghman.py（先に ghfoot.py。1 分ほど）
武器の記録は表 $C2:EDA3 の 25〜29 番（段 1〜5）。主記憶 $1C92 が熟練度を掛けた後の間、$1C94 が威力。弾の枠は $08C0 から、＋24 が威力、＋32 が武器の記録"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
from gunhazard import WRAM, Game, data
g = Game(); e = g.e; wram = lambda: bytes(e.ram()[WRAM]); word = lambda b, a: b[a] | b[a + 1] << 8
for lv in range(5):
    r = 0x20000 + word(data, 0x2EDA3 + 2 * (25 + lv)); print(f'段 {lv + 1}：間 {word(data, r + 8)} f、威力 {word(data, r + 10)}')


def fire(gap, frames=900):
    """釦を連打して、弾の出た f と、頼まれた音の番号を返す。gap：$1C92 を書きかえる値（None ならそのまま）"""
    e.load(open('/tmp/ghfoot_0B.st', 'rb').read()); live, born, power, sounds = {}, [], set(), set()
    for f in range(frames):
        if gap: e.data.memory.assign(0x7E1C92, '<u2', gap)
        e.step(['Y'] if f % 4 < 2 else []); w = wram()
        if w[0x1F00] in (0x18, 0x19): sounds.add('%02x' % w[0x1F01])
        for a in range(0x8C0, 0xA00, 0x40):
            on = word(w, a)
            if on and not live.get(a): born.append(f); power.add(word(w, a + 0x24))
            live[a] = on
    return born, power, sounds


for gap in (None, 20, 12):
    born, power, sounds = fire(gap); d = [b - a for a, b in zip(born[2:], born[3:])]
    print(f'$1C92 ＝ {gap or word(wram(), 0x1C92)}：弾 {len(born)} 発、間 {sorted(set(d))} f、威力 {power}、音 {sounds}')
