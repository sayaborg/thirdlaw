# src/ の注に残る印（【仮】【推定】【未】【未確認】）を、前後の文つきで並べる（検証 435 章）。使い方：python3 romtools/scratch/verify/srcmarks.py 印 [印 …]
import re, glob, sys
for f in sorted(glob.glob('src/*.js') + ['src/page.html']):
    for n, l in enumerate(open(f, encoding='utf8'), 1):
        for m in re.finditer('【(?:%s)[^】]*】' % '|'.join(sys.argv[1:] or ['仮', '推定', '未']), l): print('%s:%d …%s…\n' % (f[4:], n, l[max(0, m.start() - 230):m.end() + 130].strip()))
