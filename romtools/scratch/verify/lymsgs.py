# レイノス：知らせの文（番地を $DA1A に書く所）を ROM から全部拾い、試作（src・tools）と文書にその番地があるかを並べる（検証 452 章）
import struct, glob, re
R = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); S = {f[4:]: open(f).read().split('\n') for f in glob.glob('src/*.js')}
D = open('docs/handoff/verify-20261216.md').read() + ''.join(open(f).read() for f in glob.glob('docs/handoff/leynos-code*.md'))
for a in range(0x400, 0x40000, 2):
    t = struct.unpack_from('>I', R, a + 2)[0]
    if R[a:a + 2] == b'\x21\xfc' and R[a + 6:a + 8] == b'\xda\x1a' or R[a:a + 2] == b'\x23\xfc' and R[a + 6:a + 10] == b'\xff\xff\xda\x1a':
        k = '%X' % t; h = [(f, n + 1) for f, L in S.items() for n, l in enumerate(L) if "'%s'" % k in l]
        print('%05X' % a, k, '試作', ' '.join('%s:%d' % q for q in h[:3]) or '無し', '文書', len(re.findall(k, D)))
