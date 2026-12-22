"""検証 327：レイノス2 の物の「段」の番地（@(36,r10)・@(40,r10) に書かれる定数）を任務ごとの主記憶から全部拾い、文書に出てこない物を並べる（プ）。
  python3 l2unread.py 写し.bin …   文書は docs/ の全部。4 桁の書き方（「段 8FB4」）も「出てくる」と数える"""
import sys, re, struct, glob, os
B = 0x06000000
doc = ''.join(open(f, errors='ignore').read() for f in glob.glob('docs/**/*.md', recursive=True)).upper()
full = set(re.findall(r'0?60A[0-9A-F]{4}', doc)); full = {w[-7:] for w in full}
tail = set(re.findall(r'(?<![0-9A-F])[0-9A-F]{4}(?![0-9A-F])', doc))
def scan(fn):
    m = open(fn, 'rb').read(); out = {}
    W = lambda a: struct.unpack_from('>H', m, a - B)[0]
    for a in range(0x060A0000, 0x060B0000, 2):
        w = W(a)
        if w & 0xFFF0 != 0x1A00 | 0 and (w & 0xFFF0) != 0x1A00: pass
        if w in (0x1A09, 0x1A0A):                       # mov.l r0,@(36|40,r10)
            for k in range(1, 5):                       # すぐ前の mov.l @(d,pc),r0
                q = W(a - 2 * k)
                if q >> 8 == 0xD0:
                    p = ((a - 2 * k + 4) & ~3) + (q & 255) * 4; v = struct.unpack_from('>I', m, p - B)[0]
                    if 0x060A0000 <= v < 0x060B0000: out.setdefault(v, []).append((a, 'こま' if w == 0x1A09 else '毎f'))
                    break
    return out
for fn in sys.argv[1:]:
    o = scan(fn); un = [v for v in sorted(o) if '%07X' % v not in full]
    print(os.path.basename(fn), '段', len(o), '番地が文書に無い', len(un), 'うち 4 桁でも無い', sum('%04X' % (v & 65535) not in tail for v in un))
    print('  ', ' '.join('%04X%s←%04X' % (v & 65535, '' if '%04X' % (v & 65535) in tail else '*', o[v][0][0] & 65535) for v in un))
# 同じコード（頭の 24 バイトが同じ）を任務をまたいで 1 組にし、どの番地でも文書に無い組だけを出す
G = {}
for fn in sys.argv[1:]:
    m = open(fn, 'rb').read(); n = re.search(r'm(\d)', os.path.basename(fn)).group(1)
    for v, w in scan(fn).items(): G.setdefault(m[v - B:v - B + 24], []).append((n, v, w[0][0]))
un = [g for g in G.values() if not any('%07X' % v in full or '%04X' % (v & 65535) in tail for _, v, _ in g)]
print('組', len(G), '文書に無い組', len(un))
for g in sorted(un): print('  ', ' '.join('m%s:%04X←%04X' % (n, v & 65535, a & 65535) for n, v, a in g))
# 番地の表（検証 328）：$060Axxxx を指す語が 3 つ以上続く所を表と見て、指す先のコードのうち、文書に無く、上の「段」でも拾っていない組を出す
seen = {m2 for m2 in G}; H = {}
for fn in sys.argv[1:]:
    m = open(fn, 'rb').read(); n = re.search(r'm(\d)', os.path.basename(fn)).group(1); W = lambda a: struct.unpack_from('>I', m, a - B)[0]
    a = 0x060A0000
    while a < 0x060AFFF0:
        k = 0
        while a + 4 * k < 0x060B0000 and 0x060A0000 <= W(a + 4 * k) < 0x060B0000 and W(a + 4 * k) % 2 == 0: k += 1
        if k >= 3:
            for i in range(k):
                v = W(a + 4 * i); c = m[v - B:v - B + 24]; h = struct.unpack_from('>H', c)[0]
                if c not in seen and h not in (0, 0xFFFF): H.setdefault(c, []).append((n, v, a))
        a += 4 * max(k, 1)
OPS = lambda c: any(c[i:i + 2] in (b'\x4f\x22', b'\x00\x0b', b'\x4e\x0b', b'\x4c\x2b') for i in range(0, 24, 2)) or c[0] in (0x4F, 0xD0, 0xD1, 0xDE, 0xE0, 0x85, 0x84)   # コードらしい頭（sts.l pr・rts・jsr・定数や欄を読む）
un = [g for c, g in H.items() if OPS(c) and not any('%07X' % v in full or '%04X' % (v & 65535) in tail for _, v, _ in g)]
print('表から引く先の組', len(H), 'コードらしく文書に無い', len(un))
for g in sorted(un): print('  ', ' '.join('m%s:%04X(表%04X)' % (n, v & 65535, a & 65535) for n, v, a in g[:4]))
