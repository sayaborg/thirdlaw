"""検証 506：レイノスの飾りの枠を取る処理 $BB9A を呼ぶ所（＝飾りを作る所）と、書く処理の番地、作る所を呼ぶ所を、ROM から全部並べる（プ）。使い方：python3 lyfxcalls.py"""
import struct, glob, re
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); W = lambda a: struct.unpack_from('>H', r, a)[0]; S = lambda v, n=16: v - (1 << n) if v >> n - 1 else v
C = {}   # 呼ばれる番地 → 呼ぶ番地
for a in range(0x200, 0x20000, 2):
    w = W(a); t = None
    if w in (0x6100, 0x6000): t = a + 2 + S(W(a + 2))
    elif w >> 8 in (0x61, 0x60) and w & 255: t = a + 2 + S(w & 255, 8)
    elif w in (0x4EB8, 0x4EF8): t = W(a + 2)
    elif w in (0x4EB9, 0x4EF9): t = W(a + 2) << 16 | W(a + 4)
    if t: C.setdefault(t, []).append((a, w >> 8 in (0x61,) or w in (0x4EB8, 0x4EB9)))
src = ''.join(open(f).read() for f in glob.glob('src/*.js') + glob.glob('romtools/leynos*.py') + glob.glob('tools/*.py'))
doc = ''.join(open(f).read() for f in glob.glob('docs/handoff/*.md'))
has = lambda a: ('src' if re.search(r'\$%X\b' % a, src) else '') + ('文' if re.search(r'\$%X\b' % a, doc) else '')
starts = sorted(C)
for a, _ in C[0xBB9A]:
    h = next((W(b + 2) for b in range(a, a + 60, 2) if W(b) in (0x30FC, 0x30BC)), None)
    ent = sorted(s for s in starts if a - 70 <= s <= a)       # この作る所へ入る番地の候補
    print('作る所 $%X' % a, '処理', '$%X' % h if h else '（引数）', has(h) if h else '')
    for s in ent: print('    入口 $%X' % s, has(s), '呼ぶ所', ' '.join('%X' % c + ('' if j else '*') for c, j in C[s] if not a - 70 <= c <= a + 70)[:300])
