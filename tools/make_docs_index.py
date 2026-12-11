#!/usr/bin/env python3
# docs/INDEX.md の「一覧」の部分（印 <!-- LIST --> より下）を、文書の 1 行目の見出しから作り直す。
# 使い方：python3 tools/make_docs_index.py
import os, re
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
def title(p):
    with open(p, encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line.startswith('#'):
                return line.lstrip('#').strip()
            if line:
                return line[:80]
    return ''
def key(n):
    m = re.match(r'(.*?)-?(\d+)([a-z]?)\.md$', n)
    return (m.group(1), int(m.group(2)), m.group(3)) if m else (n, 0, '')
def table(d, pick=lambda n: True):
    names = sorted([n for n in os.listdir(os.path.join(root, d)) if n.endswith('.md') and pick(n)], key=key)
    rows = ['| 文書 | 見出し |', '|---|---|'] + ['| `%s/%s` | %s |' % (d, n, title(os.path.join(root, d, n)).replace('|', '／')) for n in names]
    return '\n'.join(rows), len(names)
out = []
series = [('ヴァルケン（SFC）の解析', 'valken-code-analysis-'), ('レイノス（MD）の解析', 'leynos-code-analysis-'), ('レイノス2（SS）の解析', 'leynos2-analysis-')]
for label, pre in series:
    t, n = table('handoff', lambda x, pre=pre: x.startswith(pre))
    out.append('### %s（`docs/handoff/`、%d 本）\n\n%s\n' % (label, n, t))
t, n = table('handoff', lambda x: not any(x.startswith(p) for _, p in series))
out.append('### 計画・引き継ぎ・そのほか（`docs/handoff/`、%d 本）\n\n%s\n' % (n, t))
if os.path.isdir(os.path.join(root, 'project-archive')):
    t, n = table('project-archive', lambda x: x != 'README.md')
    out.append('### プロジェクトから写した文書（`docs/project-archive/`、%d 本）\n\n%s\n' % (n, t))
p = os.path.join(root, 'INDEX.md'); s = open(p, encoding='utf-8').read(); mark = '<!-- LIST -->'
head = s.split(mark)[0]
open(p, 'w', encoding='utf-8').write(head + mark + '\n\n' + '\n'.join(out))
print('ok')
