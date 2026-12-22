"""検証 327：ヴァルケン・レイノスの物の「段」の番地（物の ＋0 に書く定数）を ROM から全部拾い、文書に出てこない物を並べる（プ）。l2unread.py と同じ数え方。
  python3 vlunread.py v|l   ヴァルケン＝LDA #番地／STA $00（バンク $82〜$84）、レイノス＝move.w #番地,(a6)"""
import sys, re, glob
doc = ''.join(open(f, errors='ignore').read() for f in glob.glob('docs/**/*.md', recursive=True)).upper()
tail = set(re.findall(r'(?<![0-9A-F])[0-9A-F]{4}(?![0-9A-F])', doc))
full = set(re.findall(r'\$?(8[2-4]:[0-9A-F]{4})', doc)) | set(re.findall(r'\$([0-9A-F]{4,5})(?![0-9A-F])', doc))
S = {}
if sys.argv[1] == 'v':
    r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
    for b in (2, 3, 4):
        s = r[b * 0x8000:(b + 1) * 0x8000]
        for i in range(len(s) - 5):
            if s[i] == 0xA9 and s[i + 2] >= 0x80 and s[i + 3] == 0x85 and s[i + 4] == 0: S.setdefault('%02X:%04X' % (0x80 + b, s[i + 1] | s[i + 2] << 8), []).append('%04X' % (0x8000 + i))
else:
    r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
    for i in range(0, 0x20000, 2):
        if r[i:i + 2] == b'\x3c\xbc': S.setdefault('%04X' % (r[i + 2] << 8 | r[i + 3]), []).append('%04X' % i)
un = [k for k in sorted(S) if k not in full and k[-4:] not in tail]
print('段', len(S), '文書に無い', len(un)); print(' '.join(k + '←' + ','.join(S[k][:2]) for k in un))
