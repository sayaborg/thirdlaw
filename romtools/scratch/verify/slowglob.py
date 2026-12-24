# 3 作品：遊んでいる間に「たまにだけ」変わる全体の変数（物の枠の外）を実機で拾い、文書にも試作にも番地が出てこない物を並べる（検証 610 章）。
#  使い方：python3 slowglob.py v|l|l2 状態… （1 状態 600 f。F=数 で変える）。状態の名前は拡張子なし。
#  「たまに」＝ F の間に 1〜24 回だけ変わり、2 つ以上の値を取る 1 バイト。位置・数え・絵の送りのように毎 f 変わる物は除く。
import sys, os, re, glob, warnings, collections; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
g, S = sys.argv[1], sys.argv[2:]; F = int(os.environ.get('F', 600)); R = 'assets/original/romdata/states/'
def pads(f, shoot, jump): return (['RIGHT'] if f % 240 < 180 else ['LEFT']) + ([shoot] if f % 12 < 8 else []) + ([jump] if f % 100 < 25 else [])
if g in 'vl' and g != 'l2':
    from emu import Emu; e = Emu(g)
    if g == 'v':
        RNG = [(0x0000, 0x0100), (0x1900, 0x2058)]; ram = lambda: np.frombuffer(e.ram()[0x7E0000], np.uint8)
        def hold(): [e.data.memory.assign(0x7E0000 + a, '<u2', 40) for a in (0x14D4, 0x14FE)]
        load = lambda s: e.load(open(R + s + '.bin', 'rb').read()); key = lambda f: pads(f, 'Y', 'B') + (['A'] if f % 16 < 4 else [])
    else:
        from leynos_watch import mem; RNG = [(0x8000, 0xA950), (0xB710, 0x10000)]; ram = lambda: mem(e)
        def hold(): e.data.memory.assign(0xFFB044, '>u2', HP)
        load = lambda s: e.load(open(R + 'leynos/' + s + '.bin', 'rb').read()); key = lambda f: pads(f, 'A', 'B')
else:
    from saturn_emu import Sat; e = Sat(); e.run(2); RNG = [(0x6000000 - 0x6000000 + 0x100000 + a, 0x100000 + b) for a, b in ((0x18000, 0x18824), (0x1FD00, 0x20400), (0x2F000, 0x30000))] + [(0xFF800, 0x100000)]
    def ram(): b = np.frombuffer(e.ram(), np.uint8); return b.reshape(-1, 2)[:, ::-1].reshape(-1)
    def hold(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    load = lambda s: e.load(open('/home/claude/rom/saturn_save/' + s + '.st', 'rb').read()); key = lambda f: pads(f, 'B', 'A') + (['A'] if f % 16 < 4 else [])
idx = np.concatenate([np.arange(a, b) for a, b in RNG]); cut = lambda: ram()[idx].copy()
name = (lambda a: '%08X' % (a - 0x100000 + 0x6000000 if a >= 0x100000 else a + 0x200000)) if g == 'l2' else (lambda a: '%04X' % a)
docs = ''.join(open(p).read() for p in glob.glob('docs/handoff/*.md') + glob.glob('src/*.js') + glob.glob('tools/*.py')).upper()
known = set(re.findall(r'(?<![0-9A-F])(?:0?6[0-9A-F]{6}|002F[0-9A-F]{4}|(?:FFFF)?[0-9A-F]{4})(?![0-9A-F])', docs)); known |= {k[-4:] for k in known if len(k) == 8 and k.startswith('FFFF')}; known |= {'0' + k for k in known if len(k) == 7}
isknown = lambda a: any(name(b) in known for b in (a, a & ~1, a & ~3 if g == 'l2' else a))
A = collections.defaultdict(list)
for s in S:
    try: load(s)
    except Exception as x: print(s, '読めない', x); continue
    e.step([]); 
    if g == 'l': HP = int(ram()[0xB044]) << 8 | int(ram()[0xB045])
    p = cut(); n = np.zeros(len(idx), int); ch = collections.defaultdict(list)
    for f in range(F):
        hold(); e.step(key(f)); q = cut(); d = np.nonzero(q != p)[0]; n[d] += 1
        for i in d:
            if n[i] <= 25: ch[i].append((f, int(q[i])))
        p = q
    for i in ch:
        if n[i] <= 24: A[int(idx[i])].append((s, ch[i]))
new = {a: v for a, v in A.items() if not isknown(a)}
print(g, 'たまに変わる', len(A), 'うち番地が文書に無い', len(new))
for a in sorted(new): v = new[a]; print(name(a), '状態', len(v), '｜', '; '.join(s + ' ' + ' '.join('%d:%02X' % c for c in ch[:5]) for s, ch in v[:3])[:170])
