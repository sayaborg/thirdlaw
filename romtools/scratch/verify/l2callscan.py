"""検証 341：レイノス2 の任務ごとの敵の処理（$060A0000〜$060AFFFF）から呼ばれる共通の処理（$0601xxxx〜$0603xxxx）を、呼ぶ所ごとに数え、文書に番地の無い物を並べる（プ）。
 python3 l2callscan.py 写し1.bin …"""
import sys, struct, re, glob, collections
B = 0x06000000
doc = ''.join(open(f, errors='ignore').read() for f in glob.glob('docs/**/*.md', recursive=True)).upper()
C = collections.defaultdict(lambda: collections.defaultdict(set))
for k, fn in enumerate(sys.argv[1:], 1):
    m = open(fn, 'rb').read(); W = lambda a: struct.unpack_from('>H', m, a - B)[0]; L = lambda a: struct.unpack_from('>I', m, a - B)[0]
    for a in range(0x060A0000, 0x060B0000, 2):
        w = W(a)
        if w & 0xF0FF in (0x400B, 0x402B):            # jsr／jmp @rn：前 24 命令で rn に入れた定数
            n = w >> 8 & 15
            for q in range(a - 2, a - 50, -2):
                v = W(q)
                if v >> 12 == 0xD and v >> 8 & 15 == n:
                    t = L(((q + 4) & ~3) + (v & 255) * 4)
                    if 0x06010000 <= t < 0x06040000: C[t][k].add(a)
                    break
un = [t for t in sorted(C) if not re.search(r'(?<![0-9A-F])(0?%X|%04X)(?![0-9A-F])' % (t, t & 0xFFFF), doc)]
print('共通の処理', len(C), '文書に無い', len(un))
for t in un: print('$%08X' % t, {k: ['%04X' % (x & 0xFFFF) for x in sorted(v)][:4] for k, v in C[t].items()})
