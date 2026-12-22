#!/usr/bin/env python3
"""ヴァルケンの得点（BCD、$01F2:$01F4）を足す所を ROM から全部集める。python3 romtools/valken_score.py ROM
加点の処理（$01F4 へ書く所を持つ副処理）と、そこへ来る JSR/JSL/JMP の手前の LDA #値 を並べる。"""
import sys
r = open(sys.argv[1], 'rb').read(); r = r[512:] if len(r) % 0x8000 == 512 else r
def ad(o): return '$%02X:%04X' % (0x80 + o // 0x8000, 0x8000 + o % 0x8000)
def find(p, a=0, b=None):
    o = r.find(p, a, b if b else len(r))
    while o >= 0: yield o; o = r.find(p, o + 1, b if b else len(r))
for n, p in (('STA $01F4', b'\x8d\xf4\x01'), ('STA long $01F4', b'\x8f\xf4\x01'), ('LDA $01F4', b'\xad\xf4\x01'), ('CMP $01F4', b'\xcd\xf4\x01'), ('STZ $01F4', b'\x9c\xf4\x01')):
    print(n, ' '.join(ad(o) for o in find(p)))
subs = [o for o in find(b'\xf8\xad\xf4\x01')]
print('加点の処理（SED から）', ' '.join(ad(o) for o in subs))
for s in subs:
    bk, lo = s // 0x8000, 0x8000 + s % 0x8000; w = bytes([lo & 255, lo >> 8])
    for op, nm in ((b'\x20' + w, 'JSR'), (b'\x4c' + w, 'JMP')):
        for o in find(op, bk * 0x8000, (bk + 1) * 0x8000):
            v = [('%04X' % (r[q + 1] | r[q + 2] << 8), ad(q)) for q in range(max(o - 14, 0), o) if r[q] == 0xA9 and r[q + 3:q + 5] == b'\x85\x0c']
            print('  ', ad(s), '←', nm, ad(o), v[-1] if v else '値はほかの所', r[max(0, o - 12):o].hex(' ') if not v else '')
    for op, nm in ((b'\x22' + w, 'JSL'),):
        for o in find(op):
            if r[o + 3] & 0x7f == bk: print('  ', ad(s), '←', nm, ad(o), r[max(0, o - 12):o].hex(' '))
