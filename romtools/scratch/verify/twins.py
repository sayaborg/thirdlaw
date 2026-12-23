# ほぼ同じ命令の並びの組を拾う（検証 538 章）。命令の名前と形（番地と数は落とす）が N 命令以上続けて同じ所を、離れた 2 か所の組にして、文書に番地が出るかを付ける
#  使い方：python3 twins.py v|l|l2 [N] （l2 は環境変数 L2MEM）
import sys, os, re, io, contextlib, runpy, collections, bisect
G = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 14; sys.argv = ['rominv.py', G]
with contextlib.redirect_stdout(io.StringIO()): R = runpy.run_path('romtools/scratch/verify/rominv.py')
seen, entry, text, flags, st0, hit, src = (R[k] for k in ('seen', 'entry', 'text', 'flags', 'st0', 'hit', 'src')); ents = sorted(entry)
RNG = {'v': lambda a: a >> 16 in (0x82, 0x84), 'l': lambda a: 0x1E00 <= a < 0x8000 or 0xA000 <= a < 0x10000, 'l2': lambda a: a >= 0x060A0000}[G]
I = [a for a in sorted(seen) if RNG(a)]; T = {}
if G == 'v':   # m・x の幅は、読んだ長さから直す
    from dis65816 import dis1
    r = R['r']
    def tx(a):
        for st in ((0, 0), (1, 1), (1, 0), (0, 1)):
            d = dis1(r, a >> 16 & 0x7F, a & 0xFFFF, *st)
            if d['n'] == seen[a]: return d['text']
        return d['text']
else: tx = lambda a: text(a, st0)
def norm(t): return re.sub(r'(0x|\$)[0-9a-fA-F]+|-?\b\d+\b(?!\))', '#', re.sub(r'\b[rda]\d+\b', lambda m: m[0], t))
for a in I: T[a] = tx(a)
K = [norm(T[a]) for a in I]; H = collections.defaultdict(list)
for i in range(len(I) - N):
    if len(set(K[i:i + N])) >= N // 2 and all(I[j + 1] - I[j] == seen[I[j]] for j in range(i, i + N - 1)): H[tuple(K[i:i + N])].append(i)
own = lambda a: ents[bisect.bisect_right(ents, a) - 1]; done = set(); out = []
doc = lambda e: e in hit; name = lambda a: R['name'](a)
for k, v in H.items():
    if len(v) > 8: continue
    for x in range(len(v)):
        for y in range(x + 1, len(v)):
            i, j = v[x], v[y]
            if j - i < N or (i, j) in done: continue
            s = 0
            while i - s > 0 and K[i - s - 1] == K[j - s - 1]: s += 1
            i -= s; j -= s; n = 0
            while j + n < len(I) and i + n < j and K[i + n] == K[j + n]: done.add((i + n, j + n)); n += 1
            if n < N: continue
            nums = lambda t: re.findall(r'#\$?(?:0x)?-?[0-9a-fA-F]+', t)
            df = [(name(I[i + q]), T[I[i + q]], T[I[j + q]]) for q in range(n) if nums(T[I[i + q]]) != nums(T[I[j + q]])]
            out.append((n, I[i], I[j], df))
seenp = set()
for n, a, b, df in sorted(out, key=lambda t: -t[0]):
    A, B = own(a), own(b)
    if (a, b) in seenp: continue
    seenp.add((a, b)); d = lambda lo, k: sorted({name(q) for q in hit if lo - 2 <= q <= k})[:3]
    ea, eb = I[I.index(a) + n - 1], I[I.index(b) + n - 1]; da, db = d(A, ea), d(B, eb); sa, sb = [any(lo <= q <= hi for q in src) for lo, hi in ((A, ea), (B, eb))]
    print('%d 命令' % n, name(a), '(%s)' % name(A), '文書', da or '無い', '試作' if sa else '−', '｜', name(b), '(%s)' % name(B), '文書', db or '無い', '試作' if sb else '−', '｜数の違い', len(df), '; '.join('%s→%s' % (x[1], x[2].split(' ', 1)[-1]) for x in df[:5]))
