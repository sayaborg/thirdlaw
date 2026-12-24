"""レイノス2：人型の機体が「次の動き」を引く所（乱数 & マスク → 番地の表）を、表の番地を読む命令から前後ごと出す（検証 607 章）
 python3 l2pickmask.py 写し 表を指す番地の置き場（16 進）…"""
import sys, subprocess
f = sys.argv[1]
for a in sys.argv[2:]:
    lit = int(a, 16); d = open(f, 'rb').read(); hit = []
    for i in range(max(0, lit - 0x3FC), lit, 2):                      # mov.l @(disp,pc),rn がこの置き場を読む所
        w = d[i] << 8 | d[i + 1]
        if w >> 12 == 0xD and ((i + 4) & ~3) + (w & 255) * 4 == lit: hit.append(i)
    for h in hit:
        print('== %X を %X が読む' % (lit, h)); print(subprocess.run(['python3', 'romtools/sh2dis.py', f, '06000000', '%08X' % (0x06000000 + h - 56), '46'], capture_output=True, text=True).stdout)
