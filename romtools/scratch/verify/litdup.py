# src の中で、同じ数の並び（3 つ以上）が 2 か所以上に直に書かれている所と、「よく似た」並び（同じ長さで 1 つだけ違う）を集める（検証 438 章）。注（//・/* */）は読まない
import re, glob, collections
N = r'-?(?:0x[0-9A-Fa-f]+|\d+(?:\.\d+)?)'; pat = re.compile(r'\[\s*(' + N + r'(?:\s*,\s*' + N + r'){2,})\s*\]'); D = collections.defaultdict(list)
for f in sorted(glob.glob('src/*.js')):
    if 'data' in f: continue
    t = re.sub(r'/\*.*?\*/', lambda m: '\n' * m.group().count('\n'), open(f, encoding='utf8').read(), flags=re.S)
    for i, l in enumerate(t.split('\n'), 1):
        l = re.sub(r'(?<!:)//.*', '', l)
        for m in pat.finditer(l):
            v = tuple(float(int(x, 16)) if 'x' in x else float(x) for x in re.split(r'\s*,\s*', m[1]))
            if len(set(map(abs, v))) < 2: continue
            D[v].append('%s:%d %s' % (f[4:], i, l[max(0, m.start() - 28):m.start()].strip()))
print('== 同じ並び')
for v, w in sorted(D.items(), key=lambda x: -len(x[0])):
    if len(w) > 1: print([int(x) if x == int(x) else x for x in v], ' | '.join(w[:7]))
print('== 1 つだけ違う（4 つ以上の並び）'); K = [k for k in D if len(k) >= 4]
for i, a in enumerate(K):
    for b in K[i + 1:]:
        if len(a) == len(b) and sum(x != y for x, y in zip(a, b)) == 1 and max(map(abs, a)) > 8: print([int(x) if x == int(x) else x for x in a], D[a][0], '<>', [int(x) if x == int(x) else x for x in b], D[b][0])
