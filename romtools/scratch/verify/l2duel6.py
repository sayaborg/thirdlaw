"""検証 300：任務 3 の 6 試合目（2 周目だけ）を出して、相手 $060AAA50 の段・位置・弾を書く。
  python3 romtools/scratch/verify/l2duel6.py [2 周目の印を立てるか 1/0] [見る f=3000] [保存する状態の名前]
l2_duel_m3_r5（5 試合目）で $002FFC19 と、その写し gbr＋183（内蔵の記憶。保存データの中を書きかえる）のビット 7 を立て、5 人目の耐久を 0 にし、会話を送って次へ進める。"""
import sys, os, collections, ctypes as C; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
e = W.e; P = lambda n: W.OT + 120*n; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
flag = int(sys.argv[1]) if len(sys.argv) > 1 else 1; N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; name = sys.argv[3] if len(sys.argv) > 3 else None
def w16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def keep(): w16(P(3) + 0x1C, 700)
W.load('l2_duel_m3_r5.st'); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
gb = E.gb
s = bytearray(e.save()); v = e.peekL8(0x2FFC19); print('$002FFC19 %02X  gbr+183 %02X' % (v, gb(s, 183)))
if flag:
    s[E.off(183)] |= 0x80; e.load(bytes(s))
    C.memmove(e.L.retro_get_memory_data(2) + ((0x2FFC19 - 0x200000) ^ 1), bytes([v | 0x80]), 1)
    print('→ $002FFC19 %02X  gbr+183 %02X' % (e.peekL8(0x2FFC19), gb(e.save(), 183)))
base = [n for n in range(81, 113) if u(P(n) + 4) not in (0, 0x06034FB8)]; print('5 試合目の物', [(n, '%08X' % u(P(n) + 4), e.peek16(P(n) + 0x1C)) for n in base])
for f in range(200): keep(); e.step([])
for n in base:
    if e.peek16(P(n) + 0x1C) > 100: w16(P(n) + 0x1C, 0)
old = None; seen = None; seq = []; shots = collections.Counter(); prev = {}; go = 0; ph = collections.Counter(); last = 0
for f in range(N):
    keep(); e.step(['B'] if f % 40 < 3 else [])
    c = (e.peekL8(0x2FFC35), e.peekL8(0x2FFC02), e.peek16(0x060FB7FE))
    if c != old: print('f', f, '$002FFC35 %02X $002FFC02 %02X $060FB7FE %04X' % c, '時計', e.peekL16(0x2FFC4C), 'gbr+164', E.g(164), flush=True); old = c
    for n in range(81, 113):
        h = u(P(n) + 4)
        if h != prev.get(n, 0):
            if h >> 16 == 0x060A and seen is None and h >= 0x060AA000 and f > 5: seen = n; print('f', f, '6 人目 物', n, '%08X' % h, '耐久', e.peek16(P(n) + 0x1C), '装甲', W.s16(e.peek16(P(n) + 0x1E)))
            if n == seen: seq.append((f, '%08X' % h, round(W.s16(e.peek16(P(n) + 32))/16 - W.s16(e.peek16(P(3) + 32))/16), round(W.s16(e.peek16(P(n) + 34))/16 - W.s16(e.peek16(P(3) + 34))/16), e.peek16(P(n) + 0x1C)))
        prev[n] = h
    for n in range(113, 160):
        h = u(P(n) + 4)
        if h != prev.get(n, 0) and h: shots['%08X' % h] += 1
        prev[n] = h
    if seen and u(P(seen) + 4) == 0x060AAAF4:
        q = u(P(seen))   # 段の番地（r10＋36）
        if q != last: go += q != 0x060AABE8; ph['%08X' % q] += 1; last = q; seq.append((f, '段 %08X' % q, round(W.s16(e.peek16(P(seen) + 32))/16 - W.s16(e.peek16(P(3) + 32))/16), round(W.s16(e.peek16(P(seen) + 34))/16 - W.s16(e.peek16(P(3) + 34))/16), e.peek16(P(seen) + 0x1C), '時計', e.peekL16(0x2FFC4C), '自機の耐久', e.peek16(P(3) + 0x1C)))
    if name and go == 1: open(W.SAVE + name, 'wb').write(e.save()); name = None
print('段（f、処理、自機からの横・縦 px、耐久）'); [print(' ', x) for x in seq[:80]]; print('段に入った回数', dict(ph)); print('弾の枠に入った処理', dict(shots))
