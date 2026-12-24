"""検証 580：ヴァルケンの RAM の 1 つの番地を書く命令（STA/STZ/INC/DEC/ORA でなく絶対番地）を ROM から全部拾う。
 python3 vwrites.py 19A6 14E4 …  （前の 2 命令ぶんの値も出す。x つきは dp で書く物も同じ番地になる時だけ）"""
import sys; sys.path.insert(0, 'romtools')
from emu import ROM
r = open(ROM['v'], 'rb').read()
OP = {0x8D: 'STA', 0x9C: 'STZ', 0xEE: 'INC', 0xCE: 'DEC', 0x8E: 'STX', 0x8C: 'STY', 0x0C: 'TSB', 0x1C: 'TRB'}
for t in sys.argv[1:]:
    a = int(t, 16); print('$' + t)
    for i in range(3, len(r) - 2):
        if r[i] in OP and r[i + 1] | r[i + 2] << 8 == a:
            p = r[i - 3:i]; v = 'A=%04X' % (p[1] | p[2] << 8) if p[0] == 0xA9 else ('A=%02X' % p[2] if p[1] == 0xA9 else '前 ' + p.hex())
            print('  %02X:%04X %s %s' % (0x80 | i >> 15, 0x8000 | i & 0x7FFF, OP[r[i]], '' if OP[r[i]] in ('STZ', 'INC', 'DEC') else v))
