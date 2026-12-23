# src に直に書かれた数の並び（4 つ以上）が、原作の ROM・主記憶の写しに続いた値としてあるかを探し、無い物を出す（検証 438 章）。
# 見つからない＝写し違い、とは限らない（こちらで組んだ並び・単位を直した値）。使い方：python3 romtools/scratch/verify/litrom.py l2|l|v
import re, sys, glob, numpy as np
G = sys.argv[1]
if G == 'l2': bufs = [open('/tmp/l2m%d.bin' % n, 'rb').read() for n in range(1, 8)]; end = '>'; files = ['src/l2scene.js']
elif G == 'l': bufs = [open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()]; end = '>'; files = ['src/leynos.js', 'src/leynos1.js']
else: r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); bufs = [r[512:] if len(r) % 0x8000 == 512 else r]; end = '<'; files = ['src/vscene.js', 'src/stage1.js', 'src/stage1boss.js', 'src/stage2.js', 'src/stage3.js', 'src/vmove.js']
# 幅（1・2・4 バイト）と、並びのとび（1〜8 個おき）で探す
ar = [(w, o, np.frombuffer(b[o:len(b) - (len(b) - o) % w], dtype=(end if w > 1 else '') + 'i%d' % w).astype(np.int64)) for b in bufs for w in (1, 2, 4) for o in ((0, 1) if w == 1 and False else (0,))]
def find(v):
    for sc in (1, 16, 256, 65536):
        x = [a * sc for a in v]
        if any(abs(a - round(a)) > 1e-6 for a in x): continue
        x = [int(round(a)) for a in x]
        for sg in (1, -1):
            y = [a * sg for a in x]
            for w, o, d in ar:
                lim = 1 << (8 * w - 1)
                if max(map(abs, y)) >= 2 * lim: continue
                z = [a - 2 * lim if a >= lim else a for a in y]
                for st in range(1, 9):
                    n = len(d) - st * (len(z) - 1)
                    k = max(range(len(z)), key=lambda i: abs(z[i])); c = np.flatnonzero(d[st * k:st * k + n] == z[k])
                    for i, a in enumerate(z):
                        if not len(c): break
                        c = c[d[c + st * i] == a]
                    if len(c): return (w, st, sc * sg, len(c))
    return None
N = r'-?(?:0x[0-9A-Fa-f]+|\d+(?:\.\d+)?)'; pat = re.compile(r'\[\s*(' + N + r'(?:\s*,\s*' + N + r'){3,})\s*\]'); ok = 0; miss = []; seen = {}
for f in files:
    t = re.sub(r'/\*.*?\*/', lambda m: '\n' * m.group().count('\n'), open(f, encoding='utf8').read(), flags=re.S)
    for i, l in enumerate(t.split('\n'), 1):
        l = re.sub(r'(?<!:)//.*', '', l)
        for m in pat.finditer(l):
            v = tuple(float(int(x, 16)) if 'x' in x else float(x) for x in re.split(r'\s*,\s*', m[1]))
            if len(set(v)) < 2: continue
            if v not in seen: seen[v] = find(v)
            if seen[v]: ok += 1
            else: miss.append('%s:%d …%s %s' % (f[4:], i, l[max(0, m.start() - 40):m.start()].strip(), m[0]))
print(G, '見つかった', ok, '無い', len(miss)); print('\n'.join(miss))
