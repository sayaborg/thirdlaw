# 試作の数の並び（src/*.js の [..] で、数 3 つ以上）を、ROM の中で探す（検証 513 章。向き B）
# 使い方：python3 romtools/scratch/verify/srcarrays.py ファイル.js 作品(v|l|l2) [最小の長さ 4]
#  探す形：1 バイト・2 バイト（V は下位が先、L・L2 は上位が先）と、行の幅 2〜8・16・20・32 でとびとびに置いた形。倍率は 1・16・256・1/16 など
#  出力：行の番号、並び、見つかった番地（最初の 3 つ）か「無い」。同じ行に書いてある番地の近く（0x200 以内）で見つかれば「近」
import sys, re, struct
sys.path[:0] = ['romtools']
import emu
f, G = sys.argv[1:3]; MIN = int((sys.argv + ['4'])[3])
if G == 'l2': MEM = [(m, open('/tmp/l2wram%d.bin' % m, 'rb').read(), 0x6000000) for m in range(1, 8)]
else: MEM = [(0, open(emu.ROM[G], 'rb').read(), 0)]
en = '<' if G == 'v' else '>'
def adr(o): return ('%02X:%04X' % (0x80 | o >> 15, 0x8000 | o & 0x7FFF)) if G == 'v' else '%X' % o
def off(a):   # 注に書いた番地 → ファイルの位置
    if G == 'v':
        m = re.match(r'([89][0-9A-F]):([0-9A-F]{4})', a); return (int(m[1], 16) & 0x7F) << 15 | int(m[2], 16) & 0x7FFF if m else None
    v = int(a, 16); return v - 0x6000000 if G == 'l2' else v
ADR = {'v': r'\$([89][0-9A-F]:[0-9A-F]{4})', 'l': r'\$([0-9A-F]{3,5})\b', 'l2': r'\$(060[0-9A-F]{5})'}[G]
def forms(q):
    for k in (1, 16, 256, 4096, 1 / 16):
        v = [x * k for x in q]
        if any(abs(x - round(x)) > 1e-6 for x in v): continue
        v = [round(x) for x in v]
        if all(-128 <= x < 256 for x in v): yield 'b', k, bytes(x & 255 for x in v)
        if all(-32768 <= x < 65536 for x in v): yield 'w', k, b''.join(struct.pack(en + 'H', x & 65535) for x in v)
def stride(q):
    for w in (3, 4, 5, 6, 8, 10, 12, 16, 20, 32):
        for k in (1, 16):
            v = [x * k for x in q]
            if any(x != int(x) for x in v): continue
            if all(-128 <= x < 256 for x in v): yield 'b/%d' % w, k, re.compile(b''.join(re.escape(bytes([int(x) & 255])) + (b'.{%d}' % (w - 1) if i < len(v) - 1 else b'') for i, x in enumerate(v)), re.S)
            if w > 3 and all(-32768 <= x < 65536 for x in v): yield 'w/%d' % w, k, re.compile(b''.join(re.escape(struct.pack(en + 'H', int(x) & 65535)) + (b'.{%d}' % (w - 2) if i < len(v) - 1 else b'') for i, x in enumerate(v)), re.S)
L = open(f, encoding='utf-8').read().split('\n'); n = [0, 0, 0]
for i, l in enumerate(L):
    code = l.split(' //')[0]
    if code.lstrip().startswith('//'): continue
    near = [o for a in re.findall(ADR, '\n'.join(L[max(0, i - 3):i + 2])) if (o := off(a)) is not None]
    for s in dict.fromkeys(re.findall(r'\[((?:\s*-?(?:0x[0-9A-Fa-f]+|[0-9.]+)(?:\s*/\s*[0-9]+)?\s*,){2,}\s*-?(?:0x[0-9A-Fa-f]+|[0-9.]+)(?:\s*/\s*[0-9]+)?\s*,?\s*)\]', code)):
        try: q = [eval(x) for x in s.split(',') if x.strip()]
        except Exception: continue
        if len(q) < 3 or len(set(q)) < 2: continue
        hit = []; close = None
        for m, R, _ in MEM:
            for kd, k, b in forms(q):
                p = -1; c = 0
                while (p := R.find(b, p + 1)) >= 0 and c < 4000:
                    c += 1
                    if close is None and any(abs(p - o) < 0x200 for o in near): close = (m, kd, k, p)
                    if len(hit) < 3 and len(b) >= 5: hit.append((m, kd, k, p))
            for o in near:
                if close: break
                for kd, k, rx in stride(q):
                    z = rx.search(R, max(0, o - 0x200), min(len(R), o + 0x400))
                    if z: close = (m, kd, k, z.start()); break
            if close: break
        if len(q) < MIN and close: n[0] += 1; continue
        if close: n[0] += 1; continue
        big = len(q) >= MIN
        if hit and big: n[1] += 1; print(i + 1, 'ほか', s.replace(' ', '')[:90], ' '.join('%s%s×%g@%s' % ('m%d ' % m if m else '', kd, k, adr(p)) for m, kd, k, p in hit)); continue
        n[2] += 1; print(i + 1, '無い', '番地あり' if near else '番地なし', s.replace(' ', '')[:110])
print(f, '近くで見つかった', n[0], 'ほかの所', n[1], '見つからない', n[2])
