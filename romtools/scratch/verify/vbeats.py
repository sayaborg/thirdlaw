# ヴァルケン：$83 の処理の組（＋0〜＋6 が段の番地、＋1E が武器の処理、＋30 が間合いの表）を全部拾い、間合いの表を共有する組をまとめる（検証 438 章）。使い方：python3 romtools/scratch/verify/vbeats.py
import struct, collections
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); r = r[512:] if len(r) % 0x8000 == 512 else r
W = lambda a: struct.unpack_from('<H', r, 3 * 0x8000 + (a & 0x7FFF))[0]
def beats(a):   # 数の並び → 0、飛び先
    v = []; p = a
    while W(p) and len(v) < 12: v.append(W(p)); p += 2
    return v, (W(p + 2) - a) // 2
G = collections.defaultdict(list)
for a in range(0x8000, 0xFFC0):
    h = [W(a + 2 * i) for i in range(4)]; w, t = W(a + 0x1E), W(a + 0x30)
    if not all(0x9E00 <= x < 0xF000 for x in h) or not 0x9C00 <= w < 0xA200 or not 0x8000 <= t < 0xFFC0: continue
    b, back = beats(t)
    if b and all(x < 2000 for x in b) and 0 <= back <= len(b): G[t].append((a, w, h[0]))
for t, v in sorted(G.items()): b, k = beats(t); print('表 %04X' % t, '数', b, 'くり返しは', k, '番目から', ' 組', ' '.join('%04X(武器 %04X 段 %04X)' % x for x in v))
