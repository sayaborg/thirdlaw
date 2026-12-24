"""検証 579：画面の色をまとめて替える処理を呼ぶ所を、ROM・主記憶から全部拾う（画面の白飛び・色の寄せ・暗転の見落としを探す）。
 python3 colorcalls.py v ＝ ヴァルケン（JSL/JSR の相手ごと） ／ l2 ファイル… ＝ レイノス2（番地を読む mov.l） ／ l ＝ レイノス"""
import sys, struct; sys.path.insert(0, 'romtools')
from emu import ROM
def v():
    r = open(ROM['v'], 'rb').read()
    for t in sys.argv[2:]:
        b, a = int(t[:2], 16), int(t[-4:], 16); o = []
        for i in range(len(r) - 3):
            bk = 0x80 | i >> 15
            if r[i] in (0x22, 0x5C) and r[i + 1] | r[i + 2] << 8 == a and (r[i + 3] | 0x80) == b: o.append('%02X:%04X' % (bk, 0x8000 | i & 0x7FFF))
            elif r[i] in (0x20, 0x4C) and r[i + 1] | r[i + 2] << 8 == a and bk == b: o.append('%02X:%04X*' % (bk, 0x8000 | i & 0x7FFF))
        print(t, len(o), ' '.join(o))
def l2():
    T = [int(x, 16) for x in sys.argv[2].split(',')]
    for p in sys.argv[3:]:
        d = open(p, 'rb').read(); base = 0x6000000 if len(d) > 200000 else 0x60A0000
        for i in range(0, len(d) - 1, 2):
            w = struct.unpack_from('>H', d, i)[0]
            if w >> 12 == 0xD:
                q = (i & ~3) + 4 + (w & 255) * 4
                if q < len(d) - 4 and struct.unpack_from('>I', d, q)[0] in T: print(p.split('/')[-1], '%08X' % (base + i), '%08X' % struct.unpack_from('>I', d, q)[0])
def l():
    r = open(ROM['l'], 'rb').read()
    for t in sys.argv[2:]:
        a = int(t, 16); o = []
        for i in range(0, len(r) - 3, 2):
            w = struct.unpack_from('>H', r, i)[0]; x = struct.unpack_from('>h', r, i + 2)[0]
            if w in (0x4EB8, 0x4EF8) and (x & 0xFFFFFF) == a & 0xFFFFFF: o.append('%05X' % i)
            elif w in (0x4EBA, 0x6100, 0x6000, 0x4EFA) and i + 2 + x == a: o.append('%05X' % i)
            elif w >> 8 in (0x61, 0x60) and w & 255 and i + 2 + ((w & 255) ^ 128) - 128 == a: o.append('%05X.' % i)
        print(t, len(o), ' '.join(o))
{'v': v, 'l2': l2, 'l': l}[sys.argv[1]]()
