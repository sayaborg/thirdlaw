# 検証 593：試作の注（src/）に出る原作の処理の番地のうち、ROM で 2 か所以上から直に呼ばれる物を並べる（番地・呼ぶ所の数・注のある所の数と行）。
#  使い方：python3 noteshare.py v|l|l2   （ROM は romtools/emu.py の場所、レイノス2 は主記憶の写し /tmp/l2wram1〜7.bin）
import sys, re, glob, struct, collections; sys.path[:0] = ['romtools']
G = sys.argv[1]; N = collections.defaultdict(list); pat = {'v': r'\$(8[0-9]):([0-9A-F]{4})', 'l': r'\$([0-9A-F]{4,5})(?![0-9A-F:])', 'l2': r'\$(060[0-9A-F]{5})'}[G]
FS = {'l': ['src/leynos.js', 'src/leynos1.js', 'src/sim.js', 'src/game.js'], 'v': glob.glob('src/*.js'), 'l2': ['src/l2scene.js', 'src/sim.js']}[G]
for f in FS:
    for i, l in enumerate(open(f, encoding='utf8'), 1):
        for m in set(re.findall(pat, l)): N[m if G == 'v' else int(m, 16)].append('%s:%d' % (f[4:-3], i))
C = collections.defaultdict(set)
if G == 'v':
    from emu import ROM
    r = open(ROM['v'], 'rb').read()
    for b in range(0x80, 0x88):
        for a in range(0x8000, 0xFFFC):
            i = (b & 0x7F) * 0x8000 + (a & 0x7FFF); t = r[i + 1] | r[i + 2] << 8
            if r[i] in (0x20, 0x4C): C['%02X' % b, '%04X' % t].add('%02X:%04X' % (b, a))
            elif r[i] in (0x22, 0x5C): C['%02X' % (r[i + 3] | 0x80), '%04X' % t].add('%02X:%04X' % (b, a))
elif G == 'l':
    from emu import ROM
    r = open(ROM['l'], 'rb').read(); W = lambda a: struct.unpack_from('>H', r, a)[0]; S = lambda v: v - 65536 if v > 32767 else v
    for a in range(0x200, 0x20000, 2):
        w = W(a)
        if w in (0x6100, 0x6000): C[a + 2 + S(W(a + 2))].add('%X' % a)
        elif w >> 8 == 0x61 and w & 255: C[a + 2 + (w & 255) - (256 if w & 128 else 0)].add('%X' % a)
        elif w in (0x4EB8, 0x4EF8): C[W(a + 2)].add('%X' % a)
else:
    for n in range(1, 8):
        r = open('/tmp/l2wram%d.bin' % n, 'rb').read()
        for a in range(0, len(r) - 3, 4):
            t = struct.unpack_from('>I', r, a)[0]
            if t in N: C[t].add('%d/%X' % (n, 0x06000000 + a))
for k in sorted(N, key=str):
    c = C.get(k, ()); 
    if len(c) >= 2: print(':'.join(k) if G == 'v' else '%X' % k, '呼ぶ所', len(c), sorted(c)[:9], '注', len(N[k]), N[k][:4])
