# レイノス2：主記憶（高位）の命令から、tst／and #（2^n−1）,r0 のあとの分かれを拾い、前にさかのぼって r0 の元（番地の定数）を出す（検証 418 章）
#  使い方：python3 romtools/scratch/verify/l2maskscan.py 主記憶の写し（$06000000 から）     写しは saturn_emu の ram から作る（リポジトリには置かない）
#  SH-2：tst #k,r0 は 0 の時 T＝1。bt は T＝1 で飛ぶ（0 の時に飛ぶ）、bf は T＝0 で飛ぶ（0 の時に続ける）。bt.s・bf.s も同じ
import sys, struct
d = open(sys.argv[1], 'rb').read(); W = lambda a: struct.unpack_from('>H', d, a - 0x06000000)[0]; Z = 0x06000000
def ret(t):   # 飛び先がすぐ戻るか（rts、または lds.l @r15+,pr のあとの rts、スタックを戻す命令は飛ばす）
    for i in range(10):
        w = W(t + 2 * i)
        if w == 0x000B: return True
        if w not in (0x0009, 0x4F26, 0x4F16) and w & 0xF0FF != 0x60F6 and w & 0xFF00 != 0x7F00 and w & 0xF0FF != 0x6003 and w & 0xF000 != 0xE000: return False
    return False
for a in range(Z + 0x10000, Z + 0xF0000, 2):
    w = W(a)
    if w >> 8 not in (0xC8, 0xC9): continue
    k = w & 255
    if k & (k + 1) or not k: continue
    q = a + 2
    if w >> 8 == 0xC9:   # and → tst r0,r0
        if W(q) != 0x2008: continue
        q += 2
    b = W(q)
    if b >> 8 not in (0x89, 0x8B, 0x8D, 0x8F): continue
    t = q + 4 + 2 * ((b & 255 ^ 128) - 128); lit = []
    for p in range(a - 2, a - 14, -2):
        x = W(p)
        if x >> 12 == 0xD: lit.append('%08X' % struct.unpack_from('>I', d, ((p & ~3) + 4 + (x & 255) * 4) - Z)[0])
        if x >> 8 in (0x84, 0x85) or x & 0xF00F in (0x6000, 0x6001, 0x6002) and x >> 8 & 15 == 0: lit.append('%04X' % x); break
        if x == 0x000B: break
    zero_jumps = b >> 8 in (0x89, 0x8D); back = Z <= t < Z + 0xF0000 and ret(t)
    print('%s  & %X  $%08X  元 %s  飛び先 $%08X' % (('0 の時だけしない' if back else '0 の時に飛ぶ') if zero_jumps else ('0 の時だけする' if back else '0 の時に続ける'), k, a, ' '.join(lit) or '?', t))
