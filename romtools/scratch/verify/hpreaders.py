# 3 作品：自機の耐久の欄（ヴァルケン $14D4、レイノス $B044、レイノス2 $060189A8）をじかに指す命令・語を ROM・主記憶から集める（検証 416 章）
# 使い方：python3 -W ignore romtools/scratch/verify/hpreaders.py v|l|l2
import sys, struct; sys.path[:0] = ['romtools', 'romtools/scratch/verify']; G = sys.argv[1]
if G == 'v':
    import emu; r = open(emu.ROM['v'] if isinstance(emu.ROM, dict) else emu.ROM, 'rb').read(); r = r[len(r) % 0x8000:]
    OP = {0xAD: 'lda', 0x8D: 'sta', 0xCD: 'cmp', 0xED: 'sbc', 0x6D: 'adc', 0xAE: 'ldx', 0xAC: 'ldy', 0x2C: 'bit', 0xCE: 'dec', 0xEE: 'inc', 0x9C: 'stz', 0x0D: 'ora', 0x2D: 'and', 0xBD: 'lda,x', 0xB9: 'lda,y'}
    for a in (0x14D4, 0x14D5):
        for i in range(len(r) - 2):
            if r[i + 1] | r[i + 2] << 8 == a and r[i] in OP: print('%02X:%04X' % (0x80 + i // 0x8000, 0x8000 + i % 0x8000), OP[r[i]], '%04X' % a)
elif G == 'l':
    from leynos_watch import emu; import emu as M; r = open(M.ROM['l'] if isinstance(M.ROM, dict) else M.ROM, 'rb').read()
    for i in range(0, len(r) - 3, 2):
        if r[i + 2:i + 4] == b'\xb0\x44' or r[i + 2:i + 4] == b'\xb0\x45': print('%06X' % i, r[i:i + 6].hex())
else:
    d = open('/tmp/r415/hw.bin', 'rb').read()
    for t in range(0x06018990, 0x060189C0, 4):
        b = struct.pack('>I', t)
        for i in range(0, len(d) - 3, 4):
            if d[i:i + 4] == b: print('%08X' % t, '語 %08X' % (0x6000000 + i))
