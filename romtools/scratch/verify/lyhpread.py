"""検証 347：レイノスで、物の耐久（枠 ＋$14 の**バイト**）を読む所・ほかの枠へ書く所（プ）。
〔訂正〕検証 346 の版は語（16 ビット）の命令だけを探していて、耐久を読む所を 1 つも拾えていなかった。
  ＋$14 を使う命令を、$001000〜$020000 からそのまま全部逆アセンブルして前後つきで書く（0 以下かを見るだけの tst.b→分かれ は数だけ）。"""
import sys, struct
from capstone import Cs, CS_ARCH_M68K, CS_MODE_M68K_000
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); W = lambda a: struct.unpack_from('>H', r, a)[0]
md = Cs(CS_ARCH_M68K, CS_MODE_M68K_000); n = 0
for a in range(0x1000, 0x20000, 2):
    i = next(md.disasm(r[a:a + 10], a), None)
    if not i or '$14(a' not in i.op_str or '.b' not in i.mnemonic: continue
    nx = next(md.disasm(r[a + i.size:a + i.size + 10], a + i.size), None)
    if i.mnemonic == 'tst.b' and nx and nx.mnemonic[:3] in ('ble', 'bgt', 'bmi', 'bpl', 'beq', 'bne', 'bge', 'blt'): n += 1; continue
    print('%05X %s %s' % (a, i.mnemonic, i.op_str), '→', nx and nx.mnemonic + ' ' + nx.op_str)
print('0 と比べるだけ', n)
