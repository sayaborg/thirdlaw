"""検証 507：ヴァルケンの番地が入っている処理から、呼ぶ側を上へたどる（JSR・JSL・JMP・処理の番地の即値・表の語）。使い方：python3 vcallup.py 84:9582 84:ADB9 …"""
import glob, sys
r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[512:] if len(r) % 1024 == 512 else r
at = lambda b, a: (b & 0x7F) * 0x8000 + a - 0x8000; nm = lambda o: '%02X:%04X' % (0x80 + o // 0x8000, o % 0x8000 + 0x8000)
def find(p, lo=0, hi=None):
    o, i = [], r.find(p, lo, hi)
    while i >= 0: o.append(i); i = r.find(p, i + 1, hi)
    return o
def start(o):   # 前の RTL・RTS・JMP・BRA の次を、処理の頭とみなす
    return [i for i in range(o - 1, max(o - 260, 0), -1) if r[i - 1] in (0x6B, 0x60) or r[i - 3] in (0x4C, 0x5C)][:3]
def refs(o):
    b, a = o // 0x8000, o % 0x8000 + 0x8000; w = bytes([a & 255, a >> 8]); out = []
    lo, hi = b * 0x8000, (b + 1) * 0x8000
    for op, n in ((0x20, 'JSR'), (0x4C, 'JMP'), (0xA9, '置く')): out += [(n, i) for i in find(bytes([op]) + w, lo, hi)]
    for i in range(max(lo, o - 128), min(hi, o + 128)):   # 近い分かれ
        if r[i] in (0x10, 0x30, 0x50, 0x70, 0x80, 0x90, 0xB0, 0xD0, 0xF0) and i + 2 + (r[i + 1] ^ 128) - 128 == o: out.append(('分かれ', i))
    for bb in (b, b | 0x80): out += [('JSL', i) for i in find(b'\x22' + w + bytes([bb]))] + [('JML', i) for i in find(b'\x5C' + w + bytes([bb]))]
    out += [('表', i) for i in find(w, 3 * 0x8000, 4 * 0x8000)] if b in (2, 4) else []
    return out
def up(o, d, seen):
    for s in start(o):
        q = refs(s)
        if q: break
    else: print('  ' * d + nm(o), '← 呼ぶ所なし（頭の候補 %s）' % [nm(x) for x in start(o)]); return
    for n, i in q[:5]:
        print('  ' * d + nm(s), '←', n, nm(i))
        if n not in ('表', '置く') and d < 4 and i not in seen: seen.add(i); up(i, d + 1, seen)
for x in sys.argv[1:]: b, a = x.split(':'); print('==', x); up(at(int(b, 16), int(a, 16)), 1, set())
