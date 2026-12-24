# ヴァルケン：物のひな形を写す呼び出し（バンク $82・$84 の LDY #ひな形 のあと 4 命令以内に、枠へ写す処理 JSR $82A4・$827B・$8252 など）を ROM から全部拾い、ひな形・処理・作る所の番地が src・文書に出てくるかを見る（検証 449 章）
import re, glob, struct, collections
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); at = lambda b, a: (b & 0x7F) * 0x8000 + a - 0x8000; W = lambda b, a: struct.unpack_from('<H', r, at(b, a))[0]
S = ''.join(open(f).read() for f in glob.glob('src/*.js') + glob.glob('tools/*.py')); V = open('docs/handoff/verify-20261216.md').read(); C = open('docs/handoff/coverage.md').read(); D = ''.join(open(f).read() for f in glob.glob('docs/handoff/valken-code-analysis-*.md')); out = collections.defaultdict(list)
for b in (0x82, 0x84):
    for a in range(0x8000, 0xFFF0):
        i = at(b, a)
        if r[i] == 0xA0 and r[i + 3] in (0x20, 0x22):
            t = struct.unpack_from('<H', r, i + 1)[0]; c = struct.unpack_from('<H', r, i + 4)[0]
            if 0x9000 <= t and (c in (0x82A4, 0x827B, 0x8252, 0x81DF, 0x8169)): out[t].append((b, a, c))
has = lambda T, h: len(re.findall(r'\b%04X\b' % h, T))
for t in sorted(out): h = W(0x83, t); print('%04X' % t, '処理 %04X' % h, '耐久', W(0x83, t + 10), 'src', has(S, t), has(S, h), '検証', has(V, t), has(V, h), '解析', has(D, t), has(D, h), '作る所', ' '.join('%X:%X' % q[:2] for q in out[t][:5]))
