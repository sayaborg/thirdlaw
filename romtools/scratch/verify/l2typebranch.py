"""検証 356：レイノス2 の任務ごとのコードで、物の種類 r10＋2（型）を読んで分かれる所を全部拾い、属する物（tools/l2kinds.py の番地。直前の物）と比べる値・分かれ先を出す。 python3 l2typebranch.py"""
import re, sys, bisect
sys.path.insert(0, 'tools'); import l2kinds
for n in range(1, 8):
    L = [l.rstrip() for l in open('/tmp/d%d.txt' % n)]
    ks = sorted((int(v[n], 16), k) for k, v in l2kinds.KINDS.items() if n in v); A = [a for a, _ in ks]; out = {}
    for i, l in enumerate(L):
        if 'mov.b @(2,r10),r0' not in l: continue
        a = int(l[:8], 16); w = [q for q in L[i + 1:i + 5]]
        t = ' '.join(re.sub(r'\s*;.*', '', q[10:]).strip() + ';' for q in w)
        j = bisect.bisect(A, a) - 1; k = ks[j][1] if j >= 0 else '?'
        out.setdefault(k, []).append('%X %s' % (a, t))
    for k, v in out.items(): print('任務', n, k, len(v)); [print('    ', x[:150]) for x in v]
