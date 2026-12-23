# ヴァルケン：プログラムのバンク（$80〜$84）で、音の頼み COP #n が書いてある所を数え、試作に音のファイルが無い番号だけ出す（試作 463）
#  決め方：RTL・RTS のすぐ後ろから順に逆アセンブルし（M・X は REP・SEP で追う。始めは両方 16 ビット）、読める命令だけを通って着いた COP を数える。別の幅で始まる処理は落ちる・ずれるので、出た所は手で読んで確かめる
#  使い方：python3 -W ignore romtools/scratch/verify/vcopscan.py ROM
import sys, os, collections
r = open(sys.argv[1], 'rb').read(); r = r[len(r) % 1024:]
L = {}
for ops, n in (('08 0A 0B 18 1A 1B 28 2A 2B 38 3A 3B 40 48 4A 4B 58 5A 5B 60 68 6A 6B 78 7A 7B 88 8A 8B 98 9A 9B A8 AA AB B8 BA BB C8 CA CB D8 DA DB E8 EA EB F8 FA FB', 1),
               ('01 02 03 04 05 06 07 10 11 12 13 14 15 16 17 21 23 24 25 26 27 30 31 32 33 34 35 36 37 41 43 45 46 47 50 51 52 53 55 56 57 61 63 64 65 66 67 70 71 72 73 74 75 76 77 80 81 83 84 85 86 87 90 91 92 93 94 95 96 97 A1 A3 A4 A5 A6 A7 B0 B1 B2 B3 B4 B5 B6 B7 C1 C2 C3 C4 C5 C6 C7 D0 D1 D2 D3 D4 D5 D6 D7 E1 E2 E3 E4 E5 E6 E7 F0 F1 F2 F3 F5 F6 F7', 2),
               ('0C 0D 0E 19 1C 1D 1E 20 2C 2D 2E 39 3C 3D 3E 44 4C 4D 4E 54 59 5D 5E 62 6C 6D 6E 79 7C 7D 7E 82 8C 8D 8E 99 9C 9D 9E AC AD AE B9 BC BD BE CC CD CE D9 DC DD DE EC ED EE F4 F9 FC FD FE', 3),
               ('0F 1F 22 2F 3F 4F 5C 5F 6F 7F 8F 9F AF BF CF DF EF FF', 4)):
    for o in ops.split(): L[int(o, 16)] = n
have = {f[4:6] for f in os.listdir('assets/original/sound/se') if f.startswith('v_se')}
C = collections.defaultdict(set)
for b in range(5):
    B = r[b << 15:(b + 1) << 15]
    for s in range(1, 0x7FF0):
        if B[s - 1] not in (0x6B, 0x60): continue
        p, m, x = s, 2, 2
        for _ in range(400):
            if p >= 0x7FF0: break
            o = B[p]
            if o in (0x00, 0x42): break
            if o == 0x02: C['%02x' % B[p + 1]].add('%02X:%04X' % (0x80 + b, p + 0x8000))
            if o == 0xC2: m, x = (2 if B[p + 1] & 0x20 else m), (2 if B[p + 1] & 0x10 else x)
            if o == 0xE2: m, x = (1 if B[p + 1] & 0x20 else m), (1 if B[p + 1] & 0x10 else x)
            n = L.get(o) or (1 + (m if o & 0x1F in (0x09,) else x))
            if o in (0x6B, 0x60, 0x40, 0x5C, 0x4C, 0x80, 0x82): break
            p += n
for k in sorted(C): print(k, '有' if k in have else '無', len(C[k]), ' '.join(sorted(C[k])[:10]))
