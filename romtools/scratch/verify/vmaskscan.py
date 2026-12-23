# ヴァルケン：AND #（2^n−1）のすぐあとの分かれを全部拾い、「0 の時だけしない」「0 の時に飛ぶ」「0 の時だけする」「0 の時に続ける」に分ける（検証 418 章）
#  使い方：python3 romtools/scratch/verify/vmaskscan.py     すぐ戻る＝飛び先が RTS・RTL。元＝AND の前の 1 命令（LDA の番地）
import glob
r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[len(r) % 0x8000:]
for bk in range(0, 5):
    B = r[bk * 0x8000:(bk + 1) * 0x8000]
    for i in range(3, 0x7FF0):
        for w in (2, 1):   # 16 ビット・8 ビット
            if B[i] != 0x29: continue
            k = B[i + 1] | (B[i + 2] << 8 if w == 2 else 0); j = i + 1 + w
            if k & (k + 1) or not 0 < k < 0x1000 or B[j] not in (0xF0, 0xD0): continue
            p = 'A5 %02X' % B[i - 1] if B[i - 2] == 0xA5 else '$%02X%02X' % (B[i - 1], B[i - 2]) if B[i - 3] == 0xAD else None
            if p is None: continue
            t = j + 2 + (B[j + 1] ^ 128) - 128; back = 0 <= t < 0x8000 and B[t] in (0x60, 0x6B)
            kind = ('0 の時だけしない' if back else '0 の時に飛ぶ') if B[j] == 0xF0 else ('0 の時だけする' if back else '0 の時に続ける')
            print('%s  & %X  $%02X:%04X  元 %s  飛び先 %04X' % (kind, k, 0x80 + bk, 0x8000 + i, p, 0x8000 + t)); break
