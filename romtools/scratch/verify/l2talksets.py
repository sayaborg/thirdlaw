# レイノス2：会話の番号（$06018A58）へ書く所を任務ごとに全部並べる（検証 515 章）
#  段階の処理（$06036FF4〜$06039100）では r6 がその番地。ほかでは数の置き場 $06018A58 を読んだ登録への mov.b r0,@rN／mov.b rM,@rN
# 使い方：python3 romtools/scratch/verify/l2talksets.py （/tmp/l2wram1..7.bin が要る）
import struct
def scan(M, lo, hi, stage):
    H = lambda a: struct.unpack_from('>H', M, a - 0x6000000)[0]; L = lambda a: struct.unpack_from('>I', M, a - 0x6000000)[0]; out = []
    imm = {}; ptr = {6: 0} if stage else {}
    for a in range(lo, hi, 2):
        w = H(a)
        if w >> 12 == 0xD:
            r = w >> 8 & 15; p = (a & ~3) + 4 + (w & 255) * 4
            if p < 0x6000000 + len(M) - 4 and L(p) == 0x06018A58: ptr[r] = 0 if stage else a
            elif r != 6 or not stage: ptr.pop(r, None)
        if w >> 12 == 0xE: imm[w >> 8 & 15] = (w & 255, a)
        if w & 0xF00F == 0x2000:
            n, m = w >> 8 & 15, w >> 4 & 15
            if n in ptr and (ptr[n] == 0 or a - ptr[n] < 40): v = imm.get(m); out.append(('%08X' % a, v[0] if v and a - v[1] <= 10 else '?'))
        if w == 0x000B and not stage: ptr = {}
    return out
for m in range(1, 8):
    M = open('/tmp/l2wram%d.bin' % m, 'rb').read()
    print('任務', m, '段階', ' '.join('%s:%s' % x for x in scan(M, 0x6036FF4, 0x6039100, 1)) if m == 1 else '（同じ）', '\n   任務の物', ' '.join('%s:%s' % x for x in scan(M, 0x60A0000, 0x60B8000, 0)))
    if m == 1: print('   共通', ' '.join('%s:%s' % x for x in scan(M, 0x6020000, 0x6036F00, 0)))
