"""検証 344：レイノス2。向きのビット（r11+6 の下 1 ビット）と、自機との横の差（r8）の符号を続けて見る所を拾い、
どちらの枝が「前」かを、分かれをたどって判定する（主記憶の写しを読むだけ。遅延スロットも数える）。
 python3 l2sidescan.py 任務の番号…   出力：番地 [向き右・自機が右, 向き右・自機が左, 向き左・自機が右, 向き左・自機が左] の行き先"""
import sys, re, subprocess
def run(I, a, face, d):
    """a から、向き face（0 右・1 左）、差の符号 d（+1 右・-1 左）でたどり、両方の判定がすんだあとの番地を返す"""
    T = None; src = None; r0 = None; r1 = None; seen = set(); n = 0; sg = {'r8': d}; pend = None
    def ex(t):
        nonlocal T, r0, src
        m = re.match(r'mov\.b @\(6,r11\),r0', t)
        if m: r0 = 'F'; return
        if re.match(r'tst #1,r0', t) and r0 == 'F': T = (face == 0); src = 'F'; return
        m = re.match(r'cmp/pz (r\d+)', t) or re.match(r'cmp/pl (r\d+)', t)
        if m and m[1] in sg: T = sg[m[1]] > 0; src = 'D'; return
        m = re.match(r'cmp/(?:gt|ge) (r\d+),(r\d+)', t)   # 差は大きいとみなす（しきい値の外）
        if m and (m[1] in sg) != (m[2] in sg): T = (sg[m[2]] > 0) if m[2] in sg else (sg[m[1]] < 0); src = 'D'; return
        m = re.match(r'neg (r\d+),(r\d+)', t)
        if m and m[1] in sg: sg[m[2]] = -sg[m[1]]; return
        m = re.match(r'mov (r\d+),(r\d+)', t)
        if m and m[1] in sg: sg[m[2]] = sg[m[1]]; return
        m = re.search(r',(r\d+)$', t)
        if m and not t.startswith(('cmp', 'tst', 'mov.b r', 'mov.w r', 'mov.l r')): sg.pop(m[1], None); r0 = None if m[1] == 'r0' else r0
        if t.startswith(('cmp', 'tst', 'shll ', 'shlr ', 'dt ')): T = None
    while n < 40 and a in I:
        n += 1; t = I[a]; m = re.match(r'(bt|bf)(/s)? 0x([0-9a-f]+)', t); b = re.match(r'bra 0x([0-9a-f]+)', t)
        if m:
            if T is None: return ('?%05X' % (a & 0xFFFFF), seen, sg)
            go = T == (m[1] == 'bt'); seen.add(src)
            if m[2]: ex(I.get(a + 2, ''))
            a = int(m[3], 16) if go else a + (4 if m[2] else 2)
            if seen >= {'F', 'D'}: return ('%05X' % (a & 0xFFFFF), seen, sg)
            continue
        if b: ex(I.get(a + 2, '')); a = int(b[1], 16); continue
        if t.startswith(('rts', 'jmp', 'jsr', 'bsr', 'braf')): return ('終%05X' % (a & 0xFFFFF), seen, sg)
        ex(t); a += 2
    return ('-', seen, sg)
for k in sys.argv[1:]:
    I = {}
    for l in subprocess.run(['python3', 'romtools/sh2dis.py', '/tmp/l2m%s.bin' % k, '06000000', '0609F000', '76000'], capture_output=True, text=True).stdout.split('\n'):
        m = re.match(r'([0-9A-F]{8})\s+(.*?)\s*(;.*)?$', l)
        if m: I[int(m[1], 16)] = m[2].strip()
    n = 0
    for a, t in sorted(I.items()):
        if t != 'mov.b @(6,r11),r0': continue
        R = [run(I, a, f, d) for f in (0, 1) for d in (1, -1)]; g = [x[0] for x in R]
        if any({'F', 'D'} <= x[1] for x in R) and len(set(g)) > 1: n += 1; print('任務', k, '%08X' % a, g, '前後で分かれる' if g[0] == g[3] and g[1] == g[2] else '')
    print('任務', k, '計', n)
