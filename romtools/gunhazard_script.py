#!/usr/bin/env python3
"""ガンハザードの「面の段取りの表」を ROM から読む。面を始めて、今の表の場所を主記憶から取り、段ごとの処理を逆アセンブルして出す。
  python3 romtools/gunhazard_script.py 面 [進めるフレーム数（始めの値 300）]
進める係の物（枠 $0E40〜$1340 のうち、処理の番地が $EAA7 の物）の ＋8〜＋A が表の場所（$C7 の中）。表は 2 バイトの番地の並びで 0 で終わり、今の段は主記憶 $1CE4。
番地は $C4 の処理。段は毎フレーム呼ばれ、$1CE4 を 1 つ増やすと次へ進む。処理が続く語（待つ画面の位置など）を取る段があり、その語は番地ではない。"""
import sys

import dis65816 as D
from gunhazard import WRAM, Game, data
from gunhazard_map import right

D.lorom = lambda bank, at: (bank & 0x3F) << 16 | at   # この ROM は HiROM


def main(stage, frames=300):
    g = Game(); g.start(0, stage)
    for f in range(int(frames)): g.e.step(right(f))
    w = g.e.ram()[WRAM]; word = lambda a: int(w[a]) | int(w[a + 1]) << 8
    at = next((word(a + 8) | int(w[a + 10] & 0x3F) << 16 for a in range(0xE40, 0x1340, 0x40) if word(a) == 0xEAA7), None)
    if at is None: sys.exit('進める係の物が無い（この面は別の形で進む）')
    print(f'表 ${0xC00000 | at:06X}、今の段 {word(0x1CE4)}'); done = set()
    for n in range(64):
        v = data[at + 2 * n] | data[at + 2 * n + 1] << 8
        if not v: break
        print(f'段 {n}：${v:04X}')
        if v > 0x4000 and v not in done: done.add(v); print('    ' + '\n    '.join(D.dis(data, 0xC4, v, 28)))


if __name__ == '__main__':
    main(*sys.argv[1:])
