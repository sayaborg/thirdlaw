# レイノス：動かす部品 $D3F6（無重力。縦横とも加速 d5、最高は中に書いた $1D000）・$D36C（横だけ。加速 d5、最高 d1）を呼ぶ所と、渡す加速・最高速を全部並べる（検証 514 章）
import sys, struct; sys.path[:0] = ['romtools']; import emu, capstone
r = open(emu.ROM['l'], 'rb').read(); md = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_M68K_000)
for T in (0xD3F6, 0xD36C, 0xD4C0):
    for a in range(0x200, 0x20000, 2):
        w = struct.unpack_from('>H', r, a)[0]
        t = struct.unpack_from('>I', r, a + 2)[0] if w in (0x4EB9, 0x4EF9) else a + 2 + struct.unpack_from('>h', r, a + 2)[0] if w in (0x6100, 0x6000) else None
        if t != T: continue
        v = {}
        for b in range(a - 40, a, 2):   # すぐ前の move.l #値,d5／d1
            q = struct.unpack_from('>H', r, b)[0]
            if q in (0x2A3C, 0x223C): v['加速' if q == 0x2A3C else '最高'] = struct.unpack_from('>I', r, b + 2)[0]
            if q in (0x2A2E, 0x222E, 0x3A2E, 0x2A2D, 0x3A2D): v['加速' if q >> 8 in (0x2A, 0x3A) else '最高'] = 'メモリ'
        print('$%X を呼ぶ $%X' % (T, a), {k: x if isinstance(x, str) else '%X=%.4f' % (x, x / 65536) for k, x in v.items()})
