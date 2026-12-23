# レイノス2：種類ごとに、地形を引く道具 $06030064 に着く共通の処理を呼ぶかを拾う（検証 386 章。プ）
#  共通の処理（$0601〜$0603）は、jsr／jmp／bsr でたどって $06030064 に着く物を集める。種類は、呼ぶ所のすぐ前にある「始めの処理の番地」（tools/l2kinds.py）の物とする（だから境目の近くは取り違えうる）。
# 使い方：python3 … 任務1の写し … 任務7の写し
import sys, struct, collections; sys.path[:0] = ['tools']
from l2kinds import NAME
B, G = 0x06000000, 0x06030064
SKIP = {0x6020DE4, 0x6020DEA, 0x6020DF6, 0x6020DFC, 0x6020E02, 0x6020E08, 0x6033088}   # 物や弾を出す道具と傷の道具。出した物の側が地形を見るだけなので、種類の動きには数えない
def calls(m, a):   # a の命令が呼ぶ先
    W = lambda a: struct.unpack_from('>H', m, a - B)[0]; w = W(a)
    if w >> 12 in (0xA, 0xB): d = w & 0xFFF; return a + 4 + 2 * (d - 4096 if d & 2048 else d)
    if w & 0xF0FF in (0x400B, 0x402B):
        for q in range(a - 2, a - 50, -2):
            v = W(q)
            if v >> 12 == 0xD and v >> 8 & 15 == w >> 8 & 15: return struct.unpack_from('>I', m, ((q + 4) & ~3) + (v & 255) * 4 - B)[0]
def body(m, f):   # rts まで（分かれは見ず、まっすぐ。途中の rts のあとも、前へ飛ぶ分かれが届く所までは続ける）
    o, end, a = set(), f, f
    while a < f + 0x600:
        w = struct.unpack_from('>H', m, a - B)[0]; c = calls(m, a)
        if c: o.add(c)
        if w >> 8 in (0x89, 0x8B, 0x8D, 0x8F): d = w & 255; end = max(end, a + 4 + 2 * (d - 256 if d & 128 else d))
        if w >> 12 == 0xA and c and f < c < f + 0x600: end = max(end, c)
        if w == 0x000B and a >= end: break
        a += 2
    return o
R = collections.defaultdict(lambda: collections.defaultdict(set)); memo = {}
def see(m, f, d=0):
    if f == G: return True
    if not 0x06010000 <= f < 0x06040000 or d > 5: return False
    if f not in memo: memo[f] = False; memo[f] = any(see(m, c, d + 1) for c in body(m, f))
    return memo[f]
for k, fn in enumerate(sys.argv[1:], 1):
    m = open(fn, 'rb').read(); memo.clear(); E = sorted(int(a, 16) for (q, a) in NAME if q == k)
    for a in range(0x060A0000, 0x060B0000, 2):
        c = calls(m, a)
        if not c or c in SKIP or not see(m, c): continue
        own = [e for e in E if e <= a]
        R[(k, NAME[(k, '%X' % own[-1])] if own else '?')][c].add(a)
    for e in E: R[(k, NAME[(k, '%X' % e)])]
for q in sorted(R): print(q[0], q[1], '見る ' + ' '.join('$%X@%s' % (c, ','.join('%04X' % (x & 0xFFFF) for x in sorted(v)[:12])) for c, v in sorted(R[q].items())) if R[q] else '見ない')
