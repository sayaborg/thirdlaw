#!/usr/bin/env python3
"""ガンハザードのプログラムを読む（HiROM。番地 = バンク下 6 bit × 0x10000 + 番地）。
  python3 romtools/gunhazard_dis.py C1:CEC1 [行数] [m8] [x8]   … そこから並べる
  python3 romtools/gunhazard_dis.py flow C1:CEC1               … 分かれ道と、バンクの中の呼び出し先をたどって、通る所を全部並べる
物（自機・敵・弾）は主記憶 $0BC0 から 0x40 バイトずつ。＋00 が今の係の番地（バンク $C1）で、dp（直接ページ）がその物の先頭を指す。"""
import sys

import dis65816 as D
import rom_paths

D.lorom = lambda bank, addr: (bank & 0x3F) << 16 | addr
ROM = open(rom_paths.ROM['g'], 'rb').read()
END = ('RTS', 'RTL', 'RTI', 'JMP', 'JML', 'BRA', 'BRL', 'BRK')
word = lambda bank, a: int.from_bytes(ROM[D.lorom(bank, a):][:2], 'little')


def flow(bank, start, m8=False, x8=False):
    """分かれ道・JSR・JMP の先をたどる。返す {番地: 命令}。係の番地を ＋00 に書く所は、次の係としてたどる"""
    seen, todo, nexts = {}, [(start, m8, x8)], set()
    while todo:
        pc, m, x = todo.pop(); lda = None
        while pc not in seen and pc < 0x10000:
            d = D.dis1(ROM, bank, pc, m, x); seen[pc] = d; m, x = d['m8'], d['x8']
            if d['mode'] in ('rel', 'rell') or d['mn'] in ('JSR', 'JMP') and d['mode'] == 'abs': todo.append((int(d['text'].split('$')[1], 16), m, x))
            if d['mn'] == 'LDA' and d['mode'] == 'immM' and d['n'] == 3: lda = d['v']
            elif d['text'] == 'STA $00' and lda and lda >= 0x100: nexts.add(lda); todo.append((lda, False, False))
            if d['mn'] in END: break
            pc += d['n']
    return seen, nexts


if __name__ == '__main__':
    a = sys.argv[1:]; follow = a[0] == 'flow'; a = a[1:] if follow else a
    bank, pc = (int(q, 16) for q in a[0].split(':'))
    if not follow: print('\n'.join(D.dis(ROM, bank, pc, int(a[1]) if len(a) > 1 else 60, 'm8' in a, 'x8' in a, False)))
    else:
        seen, nexts = flow(bank, pc, 'm8' in a, 'x8' in a); old = None
        for q in sorted(seen):
            if old is not None and q != old: print()
            if q in nexts: print(f'── 係 {q:04X}')
            print(f'{bank:02X}:{q:04X}  {seen[q]["text"]}'); old = q + seen[q]['n']
