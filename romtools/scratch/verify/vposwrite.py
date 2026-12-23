# ヴァルケン：物の位置（枠の ＋22 横・＋26 縦）を、速さを通さずに直に書きかえる命令（STA・INC・DEC $22,X／$26,X）を銀行 82〜84 から拾い、近くの番地が文書と src に出てくるかを付ける（検証 462 章）。使い方：python3 vposwrite.py
import re, glob
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); A = set()
for f in glob.glob('docs/**/*.md', recursive=True) + glob.glob('src/*.js'):
    for m in re.finditer(r'\$?(8[2-4]):([0-9A-F]{4})', open(f).read()): A.add((int(m[1], 16), int(m[2], 16)))
for bank in (0x82, 0x83, 0x84):
    o = (bank & 0x7F) * 0x8000; b = r[o:o + 0x8000]; S = sorted(a for k, a in A if k == bank)
    for m in re.finditer(rb'(\x95|\x9d|\xf6|\xfe|\xd6|\xde)(\x22|\x26)(\x00)?', b):
        op, d = m[1][0], m[2][0]
        if op in (0x9d, 0xfe, 0xde) and m[3] is None: continue
        a = 0x8000 + m.start(); low = [x for x in S if a - 0x30 <= x <= a]
        print('%02X:%04X' % (bank, a), {0x95: 'STA', 0x9d: 'STA', 0xf6: 'INC', 0xfe: 'INC', 0xd6: 'DEC', 0xde: 'DEC'}[op], '横' if d == 0x22 else '縦', '文書 ' + ' '.join('%04X' % x for x in low[-2:]) if low else '無')
