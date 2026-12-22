# 弾・爆発が当たりを見る道具を呼ぶ所と、その前の「時計の拍」の条件を洗い出す（検証 322 章）。使い方：python3 romtools/scratch/verify/hitcalls.py l|v
import sys, glob, struct, subprocess, re
if sys.argv[1] == 'l':
    from capstone import Cs, CS_ARCH_M68K, CS_MODE_M68K_000
    R = open(glob.glob('/home/claude/rom/leynos/*.md')[0], 'rb').read(); md = Cs(CS_ARCH_M68K, CS_MODE_M68K_000); W = lambda a: R[a] << 8 | R[a + 1]
    H = lambda a: struct.unpack_from('>h', R, a)[0]; T = {0x4D10: '全部の物', 0x4D1C: '弾の側で決まる', 0x4D22: '敵の枠', 0x4D7E: '自機側の枠'}
    for a in range(0x400, 0x20000, 2):
        w = W(a); d = None
        if w in (0x4EB8, 0x4EF8): d = H(a + 2) & 0xFFFF
        elif w == 0x4EB9: d = struct.unpack_from('>I', R, a + 2)[0]
        elif w in (0x6100, 0x6000, 0x4EBA): d = a + 2 + H(a + 2)
        elif w & 0xFF00 == 0x6100 and w & 255: d = a + 2 + struct.unpack('b', bytes([w & 255]))[0]
        if d not in T: continue
        pre = [i for i in md.disasm(R[a - 28:a], a - 28)]; s = ' ; '.join(i.mnemonic + ' ' + i.op_str for i in pre[-5:])
        print('%05X → %X %s | %s' % (a, d, T[d], s))
else:
    R = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read()
    for t in (0x8465, 0x84B8, 0x84FC):
        for b in (0x82, 0x83, 0x84):
            for o in range(0x7FFD):
                p = ((b & 0x7F) << 15) | o
                if R[p] == 0x20 and struct.unpack_from('<H', R, p + 1)[0] == t and b == 0x82 or R[p] == 0x22 and R[p + 1:p + 4] == bytes([t & 255, t >> 8, 0x82]): print('%02X:%04X → %04X | %s' % (b, 0x8000 + o, t, R[p - 14:p].hex(' ')))
