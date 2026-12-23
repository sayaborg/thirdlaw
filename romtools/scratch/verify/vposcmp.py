# ヴァルケン：画面の左上（$19CC・$19CE）・その限り（$19C8・$19CA）・自機（$14EC・$14F0）を直の値と比べる所と、限りへ直の値を書く所を、バンク 80〜86 から全部拾う（検証 451 章）
# 出力：番地、読む物、足し引き、比べる値（10 進）、あとの分かれ、近く（30 命令）の会話の番号
import struct
R = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); N = {0x19CC: '画面横', 0x19CE: '画面縦', 0x19C8: '左限', 0x19CA: '右限', 0x19D0: '19D0', 0x19D2: '19D2', 0x19D4: '19D4', 0x14EC: '自機横', 0x14F0: '自機縦'}
W = lambda i: struct.unpack_from('<H', R, i)[0]
for bank in range(0, 7):
    for a in range(0, 0x7FF8):
        i = bank * 0x8000 + a; op = R[i]
        if op == 0xAD and W(i + 1) in N or op == 0xA5 and 0: 
            j = i + 3; s = ''
            for _ in range(7):
                o = R[j]
                if o in (0x18, 0x38): j += 1; continue
                if o in (0x69, 0xE9): s += ('+' if o == 0x69 else '-') + str(W(j + 1)); j += 3; continue
                if o in (0x6D, 0xED) and W(j + 1) in N: s += ('+' if o == 0x6D else '-') + N[W(j + 1)]; j += 3; continue
                break
            if R[j] == 0xC9 and R[j + 3] in (0x90, 0xB0, 0x30, 0x10, 0xF0, 0xD0):
                t = ['%04X' % W(k + 1) for k in range(j, j + 90) if R[k] == 0xA9 and R[k + 3] == 0x22 and W(k + 4) == 0xDCF2]
                print('%02X:%04X' % (0x80 + bank, a + 0x8000), N[W(i + 1)] + s, W(j + 1), {0x90: '<', 0xB0: '>=', 0x30: '<(符)', 0x10: '>=(符)', 0xF0: '=', 0xD0: '!='}[R[j + 3]], '会話 ' + ','.join(t) if t else '')
        if op == 0xA9 and R[i + 3] == 0x8D and W(i + 4) in (0x19C8, 0x19CA, 0x19D0, 0x19D2): print('%02X:%04X' % (0x80 + bank, a + 0x8000), '書く', N[W(i + 4)], '←', W(i + 1))
