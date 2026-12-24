# 番地（プログラム）のすぐ前後が、文書か試作のどこに出てくるかを並べる（検証 610 章）。使い方：python3 addrnear.py 頭 番地… [幅 0x40]（頭：V は 82: など、L は - 。W=0x40 で幅を変える）
import sys, re, glob, os
P = sorted(glob.glob('docs/handoff/*.md') + glob.glob('src/*.js')); W = int(os.environ.get('W', '0x40'), 16); h = sys.argv[1]; H = '' if h == '-' else h
for a in sys.argv[2:]:
    a = int(a, 16); best = []
    for p in P:
        for m in re.finditer(r'(?<![0-9A-Fa-f])' + re.escape(H) + r'\$?([0-9A-F]{4,5})(?![0-9A-F])', open(p).read()):
            v = int(m[1], 16)
            if a - W <= v <= a + 8: best.append((a - v, '%X' % v, os.path.basename(p), m.string[max(0, m.start() - 40):m.end() + 90].replace('\n', ' ')))
    print('%X' % a, len(best), *['   ' + ' '.join(map(str, b)) for b in sorted(best, key=lambda b: abs(b[0]))[:3]], sep='\n')
