# ヴァルケン：同じ道具（JSR・JSL の先）に、直前の命令で渡す決まった値（A・X・Y の即値）を呼ぶ所ごとに並べ、文書にも試作にも番地・値が出ない物を拾う（検証 597 章）。使い方：python3 vcallargs.py ［出す道具の番地］
#  即値は、呼ぶ命令の前 14 バイトの中で、その命令までまっすぐ続く LDA/LDX/LDY #$xxxx（2 バイト）だけ
import sys, re, glob, collections; sys.path[:0] = ['romtools']
from emu import ROM
r = open(ROM['v'], 'rb').read()
txt = ' '.join(open(f, errors='replace').read() for f in glob.glob('docs/handoff/*.md') + glob.glob('src/*.js') + glob.glob('romtools/*.py') + glob.glob('tools/*.py'))
seen = set(re.findall(r'(?<![0-9A-Fa-f])[0-9A-F]{4}(?![0-9A-Fa-f])', txt))
C = collections.defaultdict(lambda: collections.defaultdict(list))
OP = {0xA9: 'A', 0xA2: 'X', 0xA0: 'Y'}
for b in (2, 4):
    B = b * 0x8000
    for i in range(B + 0x10, B + 0x7FF0):
        if r[i] == 0x22 and r[i + 3] in (0x82, 0x84, 0x86): t = '%02X:%04X' % (r[i + 3], r[i + 1] | r[i + 2] << 8); 
        elif r[i] == 0x20 and r[i + 2] >= 0x80: t = '%02X:%04X' % (0x80 + b, r[i + 1] | r[i + 2] << 8)
        else: continue
        j = i
        while r[j - 3] in OP and j > i - 12:
            v = r[j - 2] | r[j - 1] << 8; C[t][OP[r[j - 3]]].append((v, 0x8000 + i - B, b)); j -= 3
only = [a.upper() for a in sys.argv[1:]]
for t, regs in sorted(C.items()):
    for g, l in regs.items():
        vs = sorted({v for v, _, _ in l})
        if len(l) < 3 or len(vs) < 2 or only and t not in only: continue
        new = [x for x in l if x[0] >= 0x8000 and '%04X' % x[0] not in seen]
        if new or only: print(t, g, '呼ぶ所', len(l), '値', len(vs), '出ていない値', len(new), ' '.join('%04X@%02X:%04X' % (v, 0x80 + b, a) for v, a, b in (l if only else new)[:40]))
