# レイノス：同じ道具（bsr・jsr の先）に直前の命令で渡す決まった値（lea・move の即値）を、呼ぶ所ごとに並べる（検証 597 章。ヴァルケン版は vcallargs.py）。
#  使い方：python3 lycallargs.py … 番地の値のうち、文書にも試作にも出ない物 ／ python3 lycallargs.py 道具の番地 … その道具の全部の呼ぶ所
import sys, re, glob, collections; sys.path[:0] = ['romtools']
from capstone import Cs, CS_ARCH_M68K, CS_MODE_M68K_000
from emu import ROM
r = open(ROM['l'], 'rb').read(); md = Cs(CS_ARCH_M68K, CS_MODE_M68K_000); W = lambda a: r[a] << 8 | r[a + 1]
seen = set(re.findall(r'(?<![0-9A-Fa-f])[0-9A-F]{4,5}(?![0-9A-Fa-f])', ' '.join(open(f, errors='replace').read() for f in glob.glob('docs/handoff/*.md') + glob.glob('src/*.js') + glob.glob('romtools/*.py') + glob.glob('tools/*.py'))))
C = collections.defaultdict(list); a = 0x1C00; prev = []
while a < 0x11800:
    i = next(md.disasm(r[a:a + 10], a), None)
    if not i: a += 2; prev = []; continue
    m, o = i.mnemonic.split('.')[0], i.op_str
    if m in ('bsr', 'jsr') and o.startswith('$') and '(' not in o:
        C[int(o.split('.')[0][1:], 16)].append((a, dict(prev))); prev = []
    elif m in ('lea', 'movea', 'move', 'moveq') and re.match(r'^(#?\$[0-9a-f]+(\(pc\)|\.l|\.w)?), [ad]\d$', o):
        v, g = o.split(', '); prev = (prev + [(g, int(re.sub(r'[#$]|\(pc\)|\.[lw]', '', v), 16))])[-4:]
    elif m[0] == 'b' and m not in ('btst', 'bset', 'bclr') or m in ('rts', 'jmp'): prev = []
    a += i.size
only = [int(x, 16) for x in sys.argv[1:]]
for t, l in sorted(C.items()):
    if only:
        if t in only: print('%X' % t, len(l)); [print('   %X' % a, ' '.join('%s=%X' % q for q in sorted(d.items()))) for a, d in l]
        continue
    if len(l) < 3: continue
    new = [(a, g, v) for a, d in l for g, v in d.items() if 0x1C00 <= v < 0x40000 and '%X' % v not in seen and (g[0] == 'a')]
    num = collections.defaultdict(set); [num[g].add(v) for a, d in l for g, v in d.items() if g[0] == 'd']
    if new: print('%X' % t, '呼ぶ所', len(l), '出ていない番地', ' '.join('%X:%s=%X' % x for x in new[:14]))
    s = ' '.join('%s:%s' % (g, ','.join('%X' % v for v in sorted(x)[:9])) for g, x in sorted(num.items()) if len(x) > 1)
    if s: print('%X' % t, '呼ぶ所', len(l), '値', s)
