# 全面の突き合わせ（検証 511）：ROM の中の処理を、呼ぶ所からたどって全部並べ、解析文書と試作（src）に番地が出てくるかを付ける
#  使い方：python3 rominv.py v|l|l2 [出力.tsv]。主記憶は環境変数 L2MEM（l2 だけ。任務ごとに 1 MB を写したもの）。列：始め、終わり、バイト、呼ぶ所の数、（最後の列「入る所」はその番地か、番地の書かれた所）入り方（call＝呼ばれる、state＝物の処理の番地として書かれる、seed＝割り込み・表）、文書の出方（完全＝始めの番地がある、中＝中の番地だけある、無）、src の出方、文書の名前
#  たどり方：始めの番地（ベクトル、物の処理の番地として書かれる即値、ひな形の表）から、分かれと呼び出しを全部追う。番地の計算で飛ぶ所（表で飛ぶ JMP など）は、表が読める形のものだけ追う。追えなかった所は「すき間」として終わりに出す
import sys, re, glob, struct, collections, os
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
G = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else None
seen = {}; entry = collections.defaultdict(set); kind = {}; todo = []   # seen：命令の番地 → 長さ
def add(a, src, k):
    entry[a].add(src)
    if k == 'call' or a not in kind: kind[a] = k if kind.get(a) != 'state' else 'state'
    todo.append(a)
if G == 'v':
    from dis65816 import dis1
    r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[len(r) % 1024:]; B = range(0x80, 0x87)
    at = lambda a: (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF); flags = {}
    for v in (0xFFEA, 0xFFEE, 0xFFFC): a = 0x800000 | struct.unpack_from('<H', r, v - 0x8000)[0]; flags[a] = (1, 1) if v == 0xFFFC else (0, 0); add(a, 0, 'seed')
    for b in (0x80, 0x82, 0x84):
        for m in re.finditer(rb'\xA9(..)(?:\x85\x00|\x9D\x00\x00|\x99\x00\x00)', r[at(b << 16 | 0x8000):at(b << 16 | 0x8000) + 0x8000], re.S):
            t = struct.unpack('<H', m[1])[0]
            if t >= 0x8000: add(0x820000 | t, b << 16 | 0x8000 + m.start(), 'state')
    t3 = r[3 * 0x8000:4 * 0x8000]
    for i in range(len(t3) - 4):
        if t3[i + 2] == 0x83 and t3[i + 3] == 0x82 and t3[i + 1] >= 0x80: add(0x820000 | t3[i] | t3[i + 1] << 8, 0x838000 + i, 'state')
    def step(a, st):
        d = dis1(r, a >> 16 & 0x7F, a & 0xFFFF, *st); st2 = (d['m8'], d['x8']); n = a + d['n']; mn, md, v = d['mn'], d['mode'], d['v']; go = []; call = []; end = mn in ('RTS', 'RTL', 'RTI', 'JMP', 'JML', 'BRA', 'BRL', 'STP', 'BRK')
        if md == 'rel': go.append(a & 0xFF0000 | (a + 2 + (v - 256 if v > 127 else v)) & 0xFFFF)
        elif md == 'rell' and mn == 'BRL': go.append(a & 0xFF0000 | (a + 3 + v) & 0xFFFF)
        elif mn == 'JSR' and md == 'abs': call.append(a & 0xFF0000 | v)
        elif mn == 'JSL': call.append(v)
        elif mn == 'JML' and md == 'long': go.append(v)
        elif mn == 'JMP' and md == 'abs': go.append(a & 0xFF0000 | v)
        elif md == 'absxind':
            i = 0
            while i < 64:
                w = struct.unpack_from('<H', r, at(a & 0xFF0000 | v) + 2 * i)[0]
                if w < 0x8000 or (a & 0xFF0000 | v + 2 * i) in entry: break
                call.append(a & 0xFF0000 | w); i += 1
        ok = lambda t: (t >> 16 | 0x80) in B and t & 0x8000
        return d['n'], n, st2, [t | 0x800000 for t in go if ok(t)], [t | 0x800000 for t in call if ok(t)], end
    name = lambda a: '%02X:%04X' % (a >> 16, a & 0xFFFF); pats = lambda s: [int(m[1] + m[2], 16) | 0x800000 for m in re.finditer(r'\$?([089][0-6]):([89A-F][0-9A-F]{3})\b', s)]; weak = lambda s: {int(m, 16) for m in re.findall(r'(?<![0-9A-Za-z:$])\$?([89A-F][0-9A-F]{3})(?![0-9A-Za-z:])', s)}
    DOC = glob.glob('docs/handoff/valken*.md') + glob.glob('docs/project-archive/**/*.md', recursive=True); st0 = (0, 0); LIM = [(b << 16 | 0x8000, b << 16 | 0xFFFF) for b in B]
elif G == 'l':
    import capstone; md68 = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_M68K_000); r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); flags = {}; at = lambda a: a
    for i in range(1, 64):
        v = struct.unpack_from('>I', r, 4 * i)[0]
        if 0x200 <= v < 0x20000: add(v, 4 * i, 'seed')
    for m in re.finditer(rb'(?:\x3C\xBC|\x30\xBC|\x30\xFC|\x31\x7C|\x3D\x7C|\x32\xBC|\x34\xBC|\x36\xBC|\x28\xBC|\x26\xBC)(..)', r[:0x20000], re.S):
        t = struct.unpack('>H', m[1])[0]
        if 0x400 <= t and not t & 1 and not m.start() & 1 and m.group(0)[:2] in (b'\x3C\xBC', b'\x30\xBC', b'\x30\xFC', b'\x32\xBC', b'\x34\xBC', b'\x36\xBC'): add(t, m.start(), 'state')
    def step(a, st):
        i = next(md68.disasm(r[a:a + 10], a, 1), None)
        if i is None: return 2, a + 2, st, [], [], True
        mn, op = i.mnemonic, i.op_str; go = []; call = []; end = mn.split('.')[0] in ('rts', 'rte', 'jmp', 'bra', 'rtr', 'illegal', 'stop'); m = re.fullmatch(r'\$([0-9a-f]+)(?:\.[wl])?', op.split(',')[-1].strip().split('(')[0] if mn[0] in 'bjd' else ''); t = int(m[1], 16) if m else None
        if t is None and '(pc' in op and mn[0] == 'j':
            m = re.search(r'\$([0-9a-f]+)\(pc, (d\d)', op)
            if m:   # 番地の表（bra の並び）で飛ぶ形
                p = a + 2 + int(m[1], 16)
                for k in range(48):
                    if r[p + 4 * k] == 0x60 and r[p + 4 * k + 1] == 0: go.append(p + 4 * k)
                    else: break
            else:
                m = re.fullmatch(r'\$([0-9a-f]+)\(pc\)', op)
                if m: (call if mn.startswith('jsr') else go).append(int(m[1], 16) if int(m[1], 16) > 0x200 else a + 2 + int(m[1], 16))
        if t is not None and t < len(r):
            if mn.split('.')[0] in ('bsr', 'jsr'): call.append(t)
            elif mn[0] == 'b' and mn.split('.')[0] not in ('btst', 'bset', 'bclr', 'bchg') or mn[:2] == 'db' or mn.startswith('jmp'): go.append(t)
        return i.size, a + i.size, st, [q for q in go if 0x200 <= q < 0x20000], [q for q in call if 0x200 <= q < 0x20000], end
    name = lambda a: '%04X' % a; pats = lambda s: [int(m, 16) for m in re.findall(r'\$(1?[0-9A-F]{4})\b', s)]; weak = lambda s: set()
    DOC = glob.glob('docs/handoff/leynos-*.md') + glob.glob('docs/handoff/leynos1*.md'); st0 = 0; LIM = [(0x200, 0x1FFFF)]
else:
    import capstone; mdS = capstone.Cs(capstone.CS_ARCH_SH, capstone.CS_MODE_SH2 | capstone.CS_MODE_BIG_ENDIAN); mem = open(os.environ.get('L2MEM', '/tmp/l2wram1.bin'), 'rb').read(); BASE = 0x06000000; flags = {}
    CODE = [(0x06004000, 0x06040000), (0x060A0000, 0x060B0000)]; ok = lambda t: any(l <= t < h for l, h in CODE) and not t & 1
    at = lambda a: a - BASE; u16 = lambda a: struct.unpack_from('>H', mem, a - BASE)[0]; u32 = lambda a: struct.unpack_from('>I', mem, a - BASE)[0]
    PRO = (0x2FE6, 0x4F22, 0x2F86, 0x2FD6, 0x2FC6, 0x2FB6, 0x2FA6, 0x2F96); CALLER = collections.Counter()
    for i in range(0x4000, 0xFFFFC, 4):   # 主記憶の中の、処理の頭を指す 4 バイト（物の処理・表・定数）
        t = struct.unpack_from('>I', mem, i)[0]
        if ok(t) and u16(t) in PRO: add(t, BASE + i, 'state')
    def step(a, st):
        w = u16(a); go = []; call = []; end = False; hi = w >> 12
        st = dict(st)
        if hi == 0xD: st[w >> 8 & 15] = u32((a & ~3) + 4 + (w & 0xFF) * 4)
        elif w >> 8 in (0x89, 0x8B, 0x8D, 0x8F): go.append(a + 4 + 2 * ((w & 0xFF) - 256 * (w >> 7 & 1)))
        elif hi in (0xA, 0xB): (go if hi == 0xA else call).append(a + 4 + 2 * ((w & 0xFFF) - 4096 * (w >> 11 & 1))); end = hi == 0xA
        elif w & 0xF0FF in (0x400B, 0x402B):
            t = st.get(w >> 8 & 15); (call if w & 0xF0FF == 0x400B else go).append(t or 0); end = w & 0xF0FF == 0x402B
        elif w == 0x000B or w == 0x002B: end = True
        elif hi == 2 and w & 15 == 2 or hi == 1:   # 番地を物に書く
            t = st.get(w >> 4 & 15)
            if t and ok(t) and u16(t) in PRO: add(t, a, 'state')
        elif hi in (6, 7, 9, 0xE) or hi == 5 or (hi == 0 and w & 15 in (0xC, 0xD, 0xE)): st.pop(w >> 8 & 15, None)
        if end or call and w & 0xF0FF == 0x400B or hi == 0xB: pass
        return 2, a + 2, st, [q for q in go if ok(q)], [q for q in call if ok(q)], end
    name = lambda a: '%08X' % a; pats = lambda s: [int(m, 16) for m in re.findall(r'\$?(06[01][0-9A-F]{5})\b', s)] ; weak = lambda s: set()
    DOC = glob.glob('docs/handoff/leynos2*.md'); st0 = {}; LIM = CODE
def run():
    while todo:
        a = todo.pop(); st = flags.get(a, st0)
        while a not in seen:
            n, nx, st2, go, call, end = step(a, st); seen[a] = n
            for t in call: flags.setdefault(t, st2); add(t, a, 'call')
            for t in go:
                if t not in seen: flags.setdefault(t, st2); todo.append(t)
            if G == 'l2' and end and nx not in seen: seen[nx] = 2   # 遅延スロット
            a, st = nx, st2
            if end: break
def text(a, st):
    if G == 'v': return dis1(r, a >> 16 & 0x7F, a & 0xFFFF, *st)['text']
    if G == 'l': i = next(md68.disasm(r[a:a + 10], a, 1), None); return (i.mnemonic + ' ' + i.op_str) if i else 'BAD'
    i = next(mdS.disasm(mem[at(a):at(a) + 2], a), None); return (i.mnemonic + ' ' + i.op_str) if i else 'BAD'
BADV = ('BRK', 'WDM', 'STP', 'MVP', 'MVN', 'CLV', 'SED', 'WAI', 'XCE', 'RTI', 'PER', 'ORA $00', 'ORA ($00')
def likely(a, hi):   # すき間の頭が、命令の列として終わりまで読めるか
    st = st0; got = 0
    for k in range(400):
        if a >= hi: return False
        t = text(a, st); u = t.upper()
        if t == 'BAD' or G == 'v' and u.startswith(BADV) or G == 'l' and (u.startswith(('ORI.B #$0, D0', 'ORI.B #0', 'ILLEGAL', 'RESET', 'DC.')) or r[a:a + 2] == b'\0\0'): return False
        n, nx, st, go, call, end = step(a, st); got += 1
        if G != 'v' and any(q < LIM[0][0] for q in go + call): return False
        if end: return got >= 3 or (got >= 1 and t.upper().startswith(('RTS', 'RTL')))
        a = nx
    return False
run()
if G == 'l2':   # 頭が決まった形でない小さい処理：主記憶の 4 バイトが指し、命令の列として読める所
    ptr = {t for i in range(0x4000, 0xFFFFC, 4) for t in [struct.unpack_from('>I', mem, i)[0]] if ok(t) and t not in seen}; ins0 = sorted(seen)
    import bisect as _b
    for t in sorted(ptr):
        if t in seen: continue
        k = _b.bisect_left(ins0, t); hi = ins0[k] if k < len(ins0) else t + 800
        if likely(t, max(hi, t + 4)): add(t, 0, 'state'); run()
while 1:   # 表で飛ぶ先・使われない処理：終わりの命令のすぐ後ろのすき間が、命令の列として読めれば処理とみなす（入り方 gap）
    ins = sorted(seen); new = []
    for i in range(len(ins) - 1):
        a, b = ins[i] + seen[ins[i]], ins[i + 1]
        if b - a < 2 or not any(l <= a <= h for l, h in LIM): continue
        if G == 'v' and a >> 16 not in (0x80, 0x82, 0x84): continue
        for q in range(a, b, 1 if G == 'v' else 2):
            if G == 'v' and q > a and r[at(q) - 1] not in (0x60, 0x6B) and r[at(q) - 3] not in (0x4C, 0x5C) : continue
            if G == 'l' and q > a and r[q - 2:q] != b'\x4e\x75' and r[q - 4:q - 2] != b'\x4e\xf8' and r[q - 4] != 0x60: continue
            if G == 'l2' and u16(q) not in PRO: continue
            if likely(q, b): new.append(q); break
    if not new: break
    for q in new: add(q, 0, 'gap')
    run()
DOC += ['docs/handoff/coverage.md', 'docs/handoff/verify-20261216.md'] + glob.glob('docs/handoff/design-review*.md'); hit = collections.defaultdict(set); wk = collections.defaultdict(set)
for p in DOC:
    s = open(p, encoding='utf-8').read(); q = os.path.basename(p)
    for t in pats(s): hit[t].add(q)
    if not q.startswith(('verify', 'design', 'coverage')):
        for t in weak(s): wk[t].add(q)
S = ''.join(open(p, encoding='utf-8').read() for p in glob.glob('src/*.js') + glob.glob('romtools/*.py') + glob.glob('tools/*.py')); src = set(pats(S))
E = sorted(a for a in entry if a in seen); ins = sorted(seen); import bisect
rows = []
for i, a in enumerate(E):
    b = E[i + 1] if i + 1 < len(E) else a + 0x1000; j = bisect.bisect_left(ins, a); k = bisect.bisect_left(ins, b); body = ins[j:k]; size = sum(seen[x] for x in body); rng = range(a, (body[-1] if body else a) + 1)
    inner = [x for x in rng if x in hit]; d = '完全' if a in hit else '中' if inner else '弱' if a & 0xFFFF in wk and G == 'v' else '無'; names = sorted({q for x in ([a] if a in hit else inner) for q in hit[x]})
    rows.append((name(a), name(rng[-1]), size, len(entry[a]), kind[a], d, '有' if a in src else '中' if any(x in src for x in rng) else '無', ' '.join(names)[:120], ' '.join(name(x) for x in sorted(entry[a]) if x)[:80]))
c = collections.Counter(q[5] for q in rows); z = collections.Counter()
for q in rows: z[q[5]] += q[2]
print(G, '処理', len(rows), 'バイト', sum(q[2] for q in rows), '文書：', dict(c), 'バイト', dict(z))
if out: open(out, 'w', encoding='utf-8').write('始め\t終わり\tバイト\t呼ぶ所\t入り方\t文書\tsrc\t文書の名前\t入る所\n' + '\n'.join('\t'.join(map(str, q)) for q in rows) + '\n')
gap = [(ins[i] + seen[ins[i]], ins[i + 1]) for i in range(len(ins) - 1) if ins[i + 1] - ins[i] - seen[ins[i]] > 24]
print('たどれなかったすき間（表・絵・使わない処理も入る）', len(gap), '合計', sum(b - a for a, b in gap if b - a < 0x8000)); print(' '.join('%s-%s' % (name(a), name(b)) for a, b in sorted(gap, key=lambda q: q[0] - q[1])[:12]))
