# レイノス：物を作る所（空いた枠を取る呼び出しのあと、枠の先頭へ move.w #処理,(a0)+ を書く所）を ROM から全部拾い、処理の番地と「作る所の番地」が src/leynos*.js・文書に出てくるかを見る（検証 449 章）
import re, glob, struct
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); S = ''.join(open(f).read() for f in glob.glob('src/leynos*.js') + ['tools/make_leynos.py', 'src/sim.js', 'src/game.js', 'src/page.html']); V = open('docs/handoff/verify-20261216.md').read(); D = ''.join(open(f).read() for f in glob.glob('docs/handoff/leynos-code-analysis-*.md'))
w = lambda a: struct.unpack_from('>H', r, a)[0]; out = {}; prev = -99
for a in range(0x1000, 0x20000, 2):
    if w(a) == 0x30FC and a + 4 < len(r):
        if a - prev > 0x10 or w(prev) != 0x30FC and prev < 0:
            # 並びの先頭：直前 6 語のうちに枠を取る beq/bne か movea があるか
            pre = [w(a - 2 * k) for k in range(1, 7)]
            if any((p >> 8) in (0x67, 0x66, 0x65, 0x64, 0x6A, 0x6B) for p in pre) and 0x2000 <= w(a + 2) < 0x8000: out.setdefault(w(a + 2), []).append(a)
        prev = a
    elif a - prev < 0x10 and (w(a) in (0x4258, 0x4218, 0x4298, 0x20FC, 0x10FC, 0x30C0, 0x30C1, 0x20C0) or True) and w(a) in (0x4258, 0x4218, 0x4298, 0x20FC, 0x10FC): prev = a
has = lambda T, h: len(re.findall(r'\$?\b%04X\b' % h, T))
for h in sorted(out): print('%04X' % h, 'src', has(S, h), '検証', has(V, h), '解析', has(D, h), '作る所', ' '.join('%X' % a for a in out[h][:8]))
