# 物の処理の番地のうち、文書にも src/ にも出てこない物を機械で拾う（試作 598）。使い方：python3 -W ignore … l
#  レイノス：move.w #番地,(An)・(An)+・0(An)。番地らしい値（$1000〜$FFFE の偶数で、そこから先の始めの語が命令として読める物）だけ
import re, glob, sys
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); rd = lambda p: ''.join(open(f, encoding='utf8').read() for f in p).upper()
doc = rd(glob.glob('docs/**/*.md', recursive=True)); src = rd(glob.glob('src/*')); S = {}; has = lambda h, t: re.search(r'(?<![0-9A-F])0*%X(?![0-9A-F])' % h, t)
for o in range(0x200, 0x18000, 2):
    w = r[o] << 8 | r[o + 1]
    if w & 0xF1FF in (0x30BC, 0x30FC) or w & 0xF1FF == 0x317C and r[o + 4:o + 6] == b'\0\0':
        h = r[o + 2] << 8 | r[o + 3]
        if h >= 0x1000 and h % 2 == 0 and r[h] in (0x4E, 0x4A, 0x52, 0x53, 0x54, 0x55, 0x30, 0x32, 0x3C, 0x3D, 0x61, 0x41, 0x43, 0x45, 0x42, 0x08, 0x0C, 0x06, 0x04, 0x70, 0x60, 0x20, 0x22, 0x48): S.setdefault(h, []).append(o)
print('番地', len(S)); print('文書にも src/ にも無い', [('%X' % h, ['%X' % x for x in s[:3]]) for h, s in sorted(S.items()) if not has(h, doc) and not has(h, src)])
