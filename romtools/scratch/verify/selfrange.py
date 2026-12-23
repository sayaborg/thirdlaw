# 物が自分の位置を決まった数と比べる所を拾う（検証 539 章。動ける範囲の限り・折り返す所・消える所）。使い方：python3 selfrange.py v|l
#  v：DP の $22（画面の横）・$26（画面の縦）、l：$c(a6)（横）・$8(a6)（縦）。読んでから 8 命令の中で、定数と比べるか、画面の位置を足して比べる所
import sys, re, io, contextlib, runpy, bisect
G = sys.argv[1]; sys.argv = ['rominv.py', G]
with contextlib.redirect_stdout(io.StringIO()): R = runpy.run_path('romtools/scratch/verify/rominv.py')
seen, entry, hit, src = (R[k] for k in ('seen', 'entry', 'hit', 'src')); ents = sorted(entry)
RNG = (lambda a: a >> 16 in (0x82, 0x84)) if G == 'v' else (lambda a: 0x1E00 <= a < 0x8000 or 0xA000 <= a < 0x10000)
if G == 'v':
    from dis65816 import dis1
    r = R['r']
    def tx(a):
        for st in ((0, 0), (1, 1), (1, 0), (0, 1)):
            d = dis1(r, a >> 16 & 0x7F, a & 0xFFFF, *st)
            if d['n'] == seen[a]: break
        return d['text']
    own = {'LDA $22': '横', 'LDA $26': '縦'}
else:
    tx = lambda a: R['text'](a, R['st0']); own = {}
sg = lambda v: v - 65536 if v > 32767 else v
I = [a for a in sorted(seen) if RNG(a)]; n = 0; last = 0
for k, a in enumerate(I):
    t = tx(a); ax = own.get(t.strip()) if G == 'v' else None
    if G == 'l':
        m = re.match(r'cmpi\.w #\$?(-?[0-9a-f]+), \$(8|c)\(a6\)', t)
        if m: ax = '横' if m[2] == 'c' else '縦'
        else:
            m = re.match(r'move\.w \$(8|c)\(a6\), (d\d)', t); ax = m and ('横' if m[1] == 'c' else '縦')
    if not ax: continue
    o = []
    for q in I[k:k + 9]:
        u = tx(q)
        if q != a and (own.get(u.strip()) if G == 'v' else re.match(r'move\.w \$(8|c)\(a6\)', u)): break
        u2 = re.sub(r'#\$([0-9A-Fa-f]{2,4})\b', lambda m: '#%d' % sg(int(m[1], 16)), u)
        if re.match(r'(CMP|ADC|SBC|cmpi|addi|subi|add\.w \$f|cmp\.w|LDA|B[A-Z]{2} |b[a-z]{2}\.|BPL|BMI)', u): o.append(u2.strip())
        if re.match(r'(RTS|RTL|rts|JMP|jmp)', u): break
    if any(re.match(r'(CMP|cmpi)\S* #', x) for x in o):
        e = ents[bisect.bisect_right(ents, a) - 1]; n += 1; nm = R['name'](e)
        print(R['name'](a), '(%s%s)' % (nm, '' if e in hit else ' 文書無い'), ax, ' | '.join(o))
print(n)
