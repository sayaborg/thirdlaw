"""検証 527：ヴァルケンの物の処理（バンク 82）が、共通の処理のどれを呼ぶかを数える。使い方：python3 vshared.py [呼ぶ所の数の下限 6]
 出す値：バンク 82・84 の中で何か所から呼ばれるか、の多い順"""
import sys, collections; sys.path[:0] = ['romtools']
import emu
r = open(emu.ROM['v'], 'rb').read(); C = collections.defaultdict(list)
for b in (2, 4):
    B = r[b * 0x8000:(b + 1) * 0x8000]
    for i in range(0x7ffc):
        op = B[i]; a = B[i + 1] | B[i + 2] << 8
        if op in (0x20, 0x4C) and a >= 0x8000: C['%02X:%04X' % (0x80 + b, a)].append((b, 0x8000 + i))
        if op in (0x22, 0x5C) and a >= 0x8000 and B[i + 3] in (0x80, 0x82, 0x84, 0x86): C['%02X:%04X' % (B[i + 3], a)].append((b, 0x8000 + i))
K = int(sys.argv[1]) if len(sys.argv) > 1 else 6
for k, v in sorted(C.items(), key=lambda q: -len(q[1])):
    if len(v) >= K: print(k, len(v))
