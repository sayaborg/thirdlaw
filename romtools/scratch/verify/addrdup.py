# src の中で同じ原作の番地が 2 つ以上の行に出る所を集める（同じ処理を別々に書いた疑い。検証 438 章）。使い方：python3 romtools/scratch/verify/addrdup.py [番地で始まる絞りこみ]
import re, glob, sys, collections
pat = re.compile(r'\$(8[0-5]:[0-9A-F]{4}|060[0-9A-F]{5}|[0-9A-F]{4,5})\b'); D = collections.defaultdict(list); T = {}
for f in sorted(glob.glob('src/*.js')):
    for i, l in enumerate(open(f, encoding='utf8'), 1):
        T[f, i] = l
        for a in set(pat.findall(l)): D[a].append((f, i))
q = sys.argv[1] if len(sys.argv) > 1 else None
for a, v in sorted(D.items()):
    if len(v) < 2: continue
    if q is None: print(a, len(v), ' '.join('%s:%d' % (f[4:], i) for f, i in v)); continue
    if not a.startswith(q): continue
    print('==', a)
    for f, i in v:
        l = T[f, i]; p = l.find(a); print('  %s:%d' % (f[4:], i), l[max(0, p - 110):p + 90].strip())
