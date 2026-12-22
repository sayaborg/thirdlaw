"""検証 357：ヴァルケンの物の段のつながり。バンク 82 で LDA #番地 → STA $00 を全部拾い、書かれる段が文書・試作に出るか、書く所がどの段の中かを出す。 python3 vstates.py"""
import glob, bisect, re
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
doc = ' '.join(open(f, errors='replace').read() for f in glob.glob('docs/handoff/valken*.md') + ['docs/handoff/coverage.md', 'docs/handoff/verify-20261216.md'])
src = ' '.join(open(f).read() for f in glob.glob('src/*.js'))
n = lambda t, s: len(re.findall(r'(?<![0-9A-Fa-f])%X(?![0-9A-Fa-f])' % t, s))
for b in (2, 4):
    d = r[b * 0x8000:(b + 1) * 0x8000]; E = []
    for i in range(len(d) - 5):
        if d[i] == 0xA9 and d[i + 3] == 0x85 and d[i + 4] == 0 and d[i + 2] >= 0x80: E.append((i + 0x8000, d[i + 1] | d[i + 2] << 8))
    H = sorted({t for _, t in E}); T = {}
    for a, t in E: T.setdefault(t, []).append('%X(%X)' % (H[bisect.bisect(H, a) - 1], a))
    for t in H: print('%02X:%X 文書 %d 試作 %d ← %s' % (0x80 + b, t, n(t, doc), n(t, src), ' '.join(T[t])))
