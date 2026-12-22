"""検証 341：ヴァルケンで、別の枠へ処理の番地を書いて物を出す所（LDA #番地／STA $0000,X|Y）を ROM から全部拾い、文書と src/ に番地が出てこない物を並べる（プ）。 python3 vspawnscan.py"""
import re, glob
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
rd = lambda fs: ''.join(open(f, errors='ignore').read() for f in fs).upper()
doc = rd(glob.glob('docs/**/*.md', recursive=True)); src = rd(glob.glob('src/*.js'))
has = lambda t, a: bool(re.search(r'(?<![0-9A-F])%04X(?![0-9A-F])' % a, t))
S = {}
for b in (0, 1, 2, 3, 4):
    s = r[b * 0x8000:(b + 1) * 0x8000]
    for i in range(len(s) - 6):
        if s[i] == 0xA9 and s[i + 2] >= 0x80 and s[i + 3] in (0x99, 0x9D) and s[i + 4] == 0 and s[i + 5] == 0:
            S.setdefault(s[i + 1] | s[i + 2] << 8, []).append('%02X:%04X' % (0x80 + b, 0x8000 + i))
print('出す物の種類', len(S))
for h in sorted(S):
    d, c = has(doc, h), has(src, h) 
    if not d or not c: print('$%04X' % h, '文書' + ('有' if d else '無'), 'src' + ('有' if c else '無'), '←', ' '.join(S[h][:6]))
