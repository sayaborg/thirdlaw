"""SH-2 の逆アセンブル（レイノス2 用）。python3 romtools/sh2dis.py <ファイル> <読み込む番地 hex> <始めの番地 hex> <命令数>
番地つきで出す。mov.l @(disp,PC) などの定数は、指している値も横に書く。"""
import sys, struct, capstone
def dis(path, base, start, n):
    d = open(path, 'rb').read(); md = capstone.Cs(capstone.CS_ARCH_SH, capstone.CS_MODE_SH2 | capstone.CS_MODE_BIG_ENDIAN); out = []
    for i in range(n):
        a = start + 2 * i; o = a - base
        if o < 0 or o + 2 > len(d): break
        w = struct.unpack('>H', d[o:o + 2])[0]; ins = next(md.disasm(d[o:o + 2], a), None); t = '%s %s' % (ins.mnemonic, ins.op_str) if ins else '.word 0x%04x' % w; note = ''
        if w >> 12 == 0xD: p = (a & ~3) + 4 + (w & 0xFF) * 4; q = p - base; note = '  ; =0x%08X' % struct.unpack('>I', d[q:q + 4])[0] if 0 <= q <= len(d) - 4 else ''
        if w >> 12 == 0x9: p = a + 4 + (w & 0xFF) * 2; q = p - base; note = '  ; =0x%04X' % struct.unpack('>H', d[q:q + 2])[0] if 0 <= q <= len(d) - 2 else ''
        out.append('%08X  %s%s' % (a, t, note))
    return out
if __name__ == '__main__':
    print('\n'.join(dis(sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16), int(sys.argv[4]))))
