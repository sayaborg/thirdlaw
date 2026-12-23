# ヴァルケン：配置の種類ごとに、出す処理（種類の表 $84:D712）を RTS/RTL まで逆アセンブルし、位置（＋22・＋26）に書く前後の命令だけを出す（検証 450 章）。配置表の点と体の置き場が違う物を探す
import subprocess, struct, re
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); T = 4 * 0x8000 + 0xD712 - 0x8000
for k in range(0, 0x84, 2):
    a = struct.unpack_from('<H', r, T + k)[0]
    if a < 0x8000: continue
    L = subprocess.run(['python3', 'romtools/dis65816.py', '84', '%X' % a, '60', 'go'], capture_output=True, text=True).stdout.splitlines(); out = []
    for i, l in enumerate(L):
        if re.search(r'\b(RTS|RTL)\b', l) and i > 8: L = L[:i + 1]; break
    for i, l in enumerate(L):
        if re.search(r'ST[AXY] \$(0?0?2[26])\b', l): out += [' / '.join(q[8:].strip() for q in L[max(0, i - 4):i + 1])]
    print('%02X $84:%04X' % (k, a), '呼ぶ', ' '.join(re.findall(r'JS[RL] (\$\w+)', '\n'.join(L)))); [print('     ', o) for o in out]
