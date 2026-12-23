# レイノス：面の準備（$EB00〜$F41F）が呼ぶ処理を全部並べ、番地が文書と src に有るかを付ける（検証 480 章）。使い方：python3 romtools/scratch/verify/lyscenecalls.py
import struct, glob, re, collections
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
D = '\n'.join(open(f, encoding='utf8').read() for f in glob.glob('docs/handoff/*.md') + glob.glob('docs/*.md')).upper(); C = '\n'.join(open(f, encoding='utf8').read() for f in glob.glob('src/*.js')).upper()
Q = collections.defaultdict(list); W = lambda o: struct.unpack_from('>H', r, o)[0]
for o in range(0xEB00, 0xF420, 2):
    w = W(o); t = None
    if w in (0x4EB8, 0x4EF8): t = W(o + 2)
    elif w in (0x4EB9, 0x4EF9) and W(o + 2) == 0: t = W(o + 4)
    elif w >> 8 in (0x61, 0x60): d = w & 0xFF; t = o + 2 + (struct.unpack_from('>h', r, o + 2)[0] if d == 0 else d - 256 * (d > 127))
    if t and not 0xEB00 <= t < 0xF420: Q[t].append('%04X' % o)
for t, L in sorted(Q.items()): print('%04X' % t, len(L), L[:4], '文書' + ('○' if '%04X' % t in D else '×'), 'src' + ('○' if '%04X' % t in C else '×'))
