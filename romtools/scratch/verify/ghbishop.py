"""ガンハザード：ジャンガ村のビショップ（定義 BBFD）の戦い方を測る：ghbishop.py [位相] [f 数]（始めは /tmp/ghjang_5.st。先に ghjang.py）
自機を左右に動かし、ビショップの耐久を保ったまま、枠の脚本の命令・絵・横縦・速さと、弾の係・出る所・速さ・威力を、替わるたびに書く"""
import sys
from collections import Counter
from ghplay import SUIT, Play, cam, four, two, u

FOE = 0xBBFD

if __name__ == '__main__':
    ph, n = (int(v) for v in (sys.argv[1:] + ['0', '2400'][len(sys.argv) - 1:])[:2]); p = Play('/tmp/ghjang_5.st', f'ghbishop{ph}'); p.save = lambda *a: None
    was, shots, pics, hp = None, {}, Counter(), 7000
    for f in range(n):
        w = p.w(); a = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == FOE), None)
        if a is None: print(f, 'いない'); break
        p.put(a + 0x24, 600); X = lambda q: two(w, q + 0x16); Y = lambda q: two(w, q + 0x1A); pics[u(w, a + 8)] += 1
        now = u(w, a), u(w, a + 0x3A), u(w, a + 8)
        if now != was: print(f, '係 %04X 命令 %04X 絵 %04X' % now, X(a), Y(a), '自機', X(SUIT), Y(SUIT), '速さ %.2f %.2f' % (four(w, a + 0xC), four(w, a + 0x10)), '左' if u(w, a + 0xA) & 0x4000 else '右', '銃 %02X' % w[a + 0x29])
        was = now; mine = two(w, SUIT + 0x24)
        if mine < hp: print('    傷', f, hp - mine)
        for q in range(0x8C0, 0xE00, 0x40):
            if not u(w, q): shots.pop(q, 0)
            elif q not in shots: shots[q] = f; print('  弾', f, f'枠 {q:X} 係 {u(w, q):04X} 絵 {u(w, q + 8):04X}', X(q), Y(q), '速さ %.2f %.2f' % (four(w, q + 0xC), four(w, q + 0x10)), '威力', u(w, q + 0x24), '定義 %04X' % u(w, q + 0x30))
            elif f - shots[q] in (8, 24, 48): print('   弾', f, f'枠 {q:X} の {f - shots[q]} f 後', X(q), Y(q), '速さ %.2f %.2f' % (four(w, q + 0xC), four(w, q + 0x10)))
        if mine < 6000: p.put(SUIT + 0x24, 7000); mine = 7000
        hp = mine; p.guard(); t = p.talk(); g = f + ph; p.step(t if t is not None else (['RIGHT'] if g // 150 % 2 == 0 else ['LEFT']) + ['B'] * (g % 230 < 30))
    print(' '.join(f'{k:04X}:{v}' for k, v in sorted(pics.items())))
