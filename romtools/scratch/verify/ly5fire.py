# レイノス 5 面目：合流のあとの敵と、強い機体（$4FCE）が撃つ間を実機で測る（検証 630 章。撃つ間の道具 lyfiregap.py では、始めの状態から敵に会えなかった）
# 使い方：python3 ly5fire.py [自機の動き still|walk] [合流のあと測る f 3000] [強い機体が出てから測る f 3400]
#  味方（$4298）を自機の所へ運んで合流させ、始めの f 数を測ってから、面の経過フレーム $8076 を 7150 に進めて強い機体を出す。自機の耐久は 16 に保つ
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
how = sys.argv[1] if len(sys.argv) > 1 else 'still'; N1 = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; N2 = int(sys.argv[3]) if len(sys.argv) > 3 else 3400
e = emu(); e.load(open(D + 'st_stage5_play.bin', 'rb').read()); e.step([])
def put(a, v, n=2):
    for i in range(n): e.data.memory.assign(0xFF0000 + a + i, '|u1', (v >> (8 * (n - 1 - i))) & 255)
met = ace = None; talk = 0; live = {}; shots = set(); last = {}; G = {}; H = collections.Counter(); P = collections.Counter(); clk = None; part = '合流のあと'; n = 0
def report(t):
    print('==', t)
    for k in sorted(H, key=lambda k: -H[k]): print('  敵 %s 弾 %d 画面に居た f %d 間' % (k, H[k], P[k]), ' '.join('%d×%d' % g for g in G.get(k, collections.Counter()).most_common(10)))
    H.clear(); G.clear(); P.clear(); last.clear()
for f in range(30000):
    mv = [] if how == 'still' or not met else (['RIGHT'] if f // 240 % 2 == 0 else ['LEFT'])
    e.step([['A'], ['B'], ['C'], ['START']][f // 8 % 4] if talk and f % 8 < 4 else mv); m = mem(e); put(0xB044, 16, 1)
    talk = w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000
    if met is None:
        for a in range(0xB05C, 0xB558, 0x2C):
            if w16(m, a) == 0x4298:
                for k in (8, 12): put(a + k, w16(m, 0xB030 + k))
            if w16(m, a) == 0x4332: met = f; print('合流 f', f); break
        continue
    c = w16(m, 0x8076)
    if c == clk: continue
    clk = c; n += 1; pos = lambda a: (s16(w16(m, a + 12)), s16(w16(m, a + 8)))
    if ace is None:
        for a in range(0xB05C, 0xB710, 0x2C):
            if w16(m, a) in (0x4FCE, 0x4F56) and w16(m, a + 0x14) >> 8 >= 20 and c > 7100: ace = n; report(part); part = '強い機体'; print('強い機体 f', f, '時計', c)
        if n == N1: put(0x8076, 7150)
    foes = {}
    for a in range(0xB1E8, 0xB710, 0x2C):
        h = w16(m, a)
        if not h: live.pop(a, None); last.pop(a, None); continue
        live.setdefault(a, '%X' % h); x, y = pos(a); foes[a] = (x, y)
        if 0 <= x < 320 and 0 <= y < 224: P[live[a]] += 1
    now = {a for a in range(0xA950, 0xB030, 0x2C) if w16(m, a) in (0x6ED4, 0x592A, 0x2E3A, 0x6E4A)}
    for a in now - shots:
        x, y = pos(a); d = sorted((abs(x - q[0]) + abs(y - q[1]), b) for b, q in foes.items()); b = d[0][1] if d and d[0][0] <= 60 else None; k = live[b] if b else '----'; H[k] += 1
        if b:
            if b in last: G.setdefault(k, collections.Counter())[n - last[b]] += 1
            last[b] = n
    shots = now
    if ace and n - ace >= N2 or n > N1 + 9000 or w16(m, 0xB750): break
report(part)
