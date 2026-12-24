# ヴァルケンの無線の会話（バンク $85）を文にして、assets/original/text/ に書き出す。
#   python3 romtools/dlg.py   （ROM の場所は emu.py の ROM に合わせる）
# 文字の表（assets/original/text/valken_charmap.json）は、ROM の文字の絵（ファイルの 0xFA401 から、16×16・1 字 32 バイト）を見て起こしたもの。
# 原作の文なので、出力は assets/original/ の外へ写さない。
# 文字の番号：00〜EF は 1 バイト。F0 xx ＝ 0xF0＋xx、F1 xx ＝ 0x1E0＋xx。
# 区切り：FD ＝ 行の頭、FC ＝ この会話の終わり、FF nn 00（nn≧0x80）＝ 話す人の顔、FA nn ＝ 話す人が替わる（顔 nn）、FF nn（nn＜0x80）＝ 主記憶 $7E:00E0＋nn×8 の文字列を差しこむ（FE まで。$80:B269。試作 608。会話で使うのは 00 ＝ 自機の人の名前だけ。プ＋実）
import json, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = {int(k, 16): v for k, v in json.load(open(os.path.join(root, 'assets', 'original', 'text', 'valken_charmap.json'), encoding='utf-8')).items()}
ROMP = os.environ.get('VALKEN_ROM', '/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc'); rom = open(ROMP, 'rb').read(); off = lambda b, a: ((b & 0x7f) << 15) | (a & 0x7fff)
NAME = ''.join(T[b] for b in rom[off(0x85, 0x8202):].split(b'\xfe', 1)[0])   # 名前の始めの値（$85:8202。主記憶の $7E:00E0 に同じ並びがある。実）
def decode(d, i=0):
    out = []; line = ''; i0 = i
    def flush():
        nonlocal line
        if line: out.append(line); line = ''
    while i < len(d):
        b = d[i]
        if b == 0xFD: flush(); i += 1
        elif b == 0xFC: flush(); return out, i + 1, True
        elif b == 0xFA: flush(); out.append('［顔 %02X］' % d[i + 1]); i += 2
        elif b == 0xFF:
            if d[i + 1] == 0x00: line += NAME; i += 2
            elif d[i + 1] == 0xFF: i += 1
            else: flush(); out.append('［顔 %02X］' % d[i + 1]); i += 3
        elif b in (0xF0, 0xF1): k = (0xF0 if b == 0xF0 else 0x1E0) + d[i + 1]; line += T.get(k, '〈%03X〉' % k); i += 2
        elif b == 0xFB: i += 1   # 語りの文が消えるまで待つ印（$80:DF8E。プ）。字は無い
        elif b >= 0xF2: line += '〈%02X〉' % b; i += 1
        else: line += T.get(b, '〈%02X〉' % b); i += 1
        if i - i0 > 3000: break
    flush(); return out, i, False
if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    a0, a1 = int(os.environ.get('A0', '820F'), 16), int(os.environ.get('A1', 'A800'), 16)
    d = rom[off(0x85, a0):off(0x85, a1)]; i = 0; n = 0; lines = []
    while i < len(d) - 4:
        o, j, ok = decode(d, i)
        if not ok: break
        lines.append('$85:%04X\t%s' % (a0 + i, '／'.join(o))); i = j; n += 1
    dst = os.path.join(root, 'assets', 'original', 'text', 'valken_dialog_85.tsv')
    open(dst, 'w', encoding='utf-8').write('\n'.join(lines) + '\n'); print('wrote', dst, n, '個、終わり $85:%04X' % (a0 + i))
