# ヴァルケン：向き 16 の絵の語の表（絵 5 つを左右・上下に返して 1 周にする形）を ROM 全体から探し、引く所を並べる（検証 509）。使い方：python3 vdirtables.py
import glob, struct
r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[len(r) % 1024:]
for i in range(len(r) - 32):
    w = struct.unpack_from('<16H', r, i); b = [x & 0x3FFF for x in w]
    if not (all(b[k] == b[-k % 16] == b[(8 - k) % 16] for k in range(16)) and 4 <= len(set(b)) <= 5 and (w[0] ^ w[8]) & 0xC000 and (w[4] ^ w[12]) & 0xC000): continue
    bank, a = 0x80 + i // 0x8000, 0x8000 + i % 0x8000; at = []
    for j in range(len(r) - 3):
        if r[j + 1] == a & 255 and r[j + 2] == a >> 8 and r[j] in (0xBD, 0xB9, 0xBF, 0xA9, 0xA2, 0xA0): at.append('%02X:%04X' % (0x80 + j // 0x8000, 0x8000 + j % 0x8000))
    print('$%02X:%04X' % (bank, a), '引く所', ' '.join(at) or '見つからない')
