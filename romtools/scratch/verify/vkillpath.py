"""検証 362：ヴァルケンの種類ごとに、処理（組の段・途中で入れかわる処理・呼ばれる処理も）をたどり、得点 $82:A916 と、倒した数で箱を出す $84:D53E に届くかを調べる（プ）。
  使い方：python3 romtools/scratch/verify/vkillpath.py   （種類の表 $84:D712＋種類。試作の得点 VPTS も並べる）"""
import sys, re; sys.path[:0] = ['romtools']
import dis65816 as D
rom = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
B = lambda b, a: rom[D.lorom(b, a)]; W = lambda b, a: B(b, a) | B(b, a + 1) << 8
SC, DR = (0x82, 0xA916), (0x84, 0xD53E)
def crawl(starts, lim=6000):
    """命令をたどる。戻り：届いた得点・箱の呼び出しの番地"""
    seen = set(); q = list(starts); hit = {SC: set(), DR: set()}
    while q and len(seen) < lim:
        b, a = q.pop(); la = None; lx = None
        while (b, a) not in seen and a >= 0x8000 and a < 0xFFFD:
            seen.add((b, a)); d = D.dis1(rom, b, a, False, False); m, v, md = d['mn'], d['v'], d['mode']
            if m == 'LDA' and md == 'immM': la = v
            elif m == 'STA' and v == 0 and md == 'dp' and la and la >= 0x8000: q.append((0x82, la))   # 処理の入れかえ
            elif m == 'LDA': la = None
            if md == 'rel' and m != 'BRA': q.append((b, int(d['text'][-4:], 16)))
            if m == 'BRA': a = int(d['text'][-4:], 16); continue
            if m in ('JSR', 'JSL') and md in ('abs', 'long'):
                t = (b, v) if m == 'JSR' else (0x80 | v >> 16 & 0x7F, v & 0xFFFF)
                if t in hit: hit[t].add('%02X:%04X' % (b, a))
                elif t[0] in (0x82, 0x84): q.append(t)
            if m == 'JMP' and md == 'abs':
                if (b, v) in hit: hit[b, v].add('%02X:%04X' % (b, a))
                q.append((b, v)); break
            if m in ('RTS', 'RTL', 'RTI', 'JMP', 'JML', 'BRL'): break
            a += d['n']
    return hit
def templates(b, a, n=70):
    out = []; ly = None
    for _ in range(n):
        d = D.dis1(rom, b, a, False, False)
        if d['mn'] == 'LDY' and d['mode'] == 'immX': ly = d['v']
        if d['mn'] in ('JSR', 'JSL') and d['v'] & 0xFFFF in (0x82A4, 0x827B, 0x82A0, 0x8277) and ly: out.append(ly)
        if d['mn'] in ('RTS', 'RTL') and out: break
        a += d['n']
    return out
V = dict((int(k, 16), int(v)) for k, v in re.findall(r'(0x[0-9A-F]{2}): (\d+)', re.search(r'VPTS = \{(.*?)\};', open('src/sim.js').read(), re.S).group(1)))
COMMON = {'82:A38E', '82:A39C'}
for k in range(0, 0x82, 2):
    s = W(0x84, 0xD712 + k)
    T = templates(0x84, s) if s >= 0x8000 else []
    if not T: print('%02X 出す処理 %04X ひな形を読めない　試作の得点 %s' % (k, s, V.get(k))); continue
    y = T[0]; st = [(0x82, W(0x83, y))]; se = W(0x83, y + 0x12)
    sets = [z for z in (se,) if z >= 0x8000]
    # 組：ひな形のうしろ（＋$12〜）か、出す処理が ＋2A に入れる番地
    a = s
    la = None
    for _ in range(60):
        d = D.dis1(rom, 0x84, a, False, False)
        if d['mn'] == 'LDA' and d['mode'] == 'immM': la = d['v']
        if d['mn'] == 'STA' and d['v'] == 0x2A and la: sets.append(la)
        if d['mn'] in ('RTS', 'RTL'): break
        a += d['n']
    dead = 0
    for z in set(sets):
        w = [W(0x83, z + 2 * i) for i in range(16)]
        if all(x >= 0x8000 for x in w[:4]) : st += [(0x82, x) for x in w[:4]]; dead = w[14]
        if dead >= 0x8000: st.append((0x82, dead))
    h = crawl(st); pt = '%X' % W(0x83, y + 12)
    # 組の ＋1C がある物は、共通の道（A36F の A38E）でなく自前の道で数える
    sc, dr = h[SC], h[DR]
    print('%02X ひな形 %04X 処理 %04X 組 %s ＋1C %04X 点 %s | 得点 %s | 箱の数え %s | 試作 %s' % (k, y, W(0x83, y), ','.join('%04X' % z for z in set(sets)) or '-', dead, pt, ' '.join(sorted(sc)) or '無', ' '.join(sorted(dr)) or '無', V.get(k)))
