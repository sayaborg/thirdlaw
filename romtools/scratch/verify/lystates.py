"""検証 357：レイノスの物の段のつながり。move.w #番地,(a6)（3CBC）を全部拾い、書く所がどの段の中か（直前の段の頭）と、書かれる段が解析の文書・試作に出るかを出す。 python3 lystates.py"""
import glob, bisect, re
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
W = lambda a: int.from_bytes(r[a:a + 2], 'big')
E = [(a, W(a + 2)) for a in range(0x1C00, 0x10000, 2) if W(a) == 0x3CBC and 0x1C00 <= W(a + 2) < 0xF000 and W(a + 2) % 2 == 0]
H = sorted({t for _, t in E} | {W(a + 2) for a in range(0x1C00, 0x12000, 2) if W(a) in (0x30BC, 0x32BC, 0x34BC, 0x3EBC) and 0x1C00 <= W(a + 2) < 0xF000})
doc = ' '.join(open(f, errors='replace').read() for f in glob.glob('docs/handoff/leynos*.md') + ['docs/handoff/coverage.md', 'docs/handoff/verify-20261216.md'])
src = ' '.join(open(f).read() for f in glob.glob('src/leynos*.js'))
n = lambda t, s: len(re.findall(r'(?<![0-9A-Fa-f])%X(?![0-9A-Fa-f])' % t, s))
T = {}
for a, t in E: T.setdefault(t, []).append((H[bisect.bisect(H, a) - 1], a))
for t in sorted(T): print('%X 文書 %d 試作 %d ← %s' % (t, n(t, doc), n(t, src), ' '.join('%X(%X)' % x for x in T[t])))
