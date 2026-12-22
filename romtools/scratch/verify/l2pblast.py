"""検証 297：自機の誘導弾の爆発（処理 $06021FD4）の長さと、敵（81〜112 番）の減りを毎 f 記録する。
  python3 romtools/scratch/verify/l2pblast.py [武器の番号=41] [状態=l2_run_m4_12000.st] [フレーム=200] [耐久を書きかえる値] [枠=1（誘導弾、X）｜2（選ぶ武器、B）] [押す f=2]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; a = sys.argv[1:]; k = int(a[0]) if a else 41; st = a[1] if len(a) > 1 else 'l2_run_m4_12000.st'; N = int(a[2]) if len(a) > 2 else 200; big = int(a[3]) if len(a) > 3 else 0; sl = int(a[4]) if len(a) > 4 else 1; hold = int(a[5]) if len(a) > 5 else 2
def u32(p): return e.peek16(p) << 16 | e.peek16(p + 2)
P = lambda n: W.OT + 120*n
W.load(st); e.run(2); W.setslot(sl, k); e.run(10)
en = [n for n in range(81, 113) if u32(P(n) + 4) not in (0, 0x06034FB8)]
if big:
    for n in en: e.poke8(P(n) + 0x1C, big >> 8); e.poke8(P(n) + 0x1D, big & 255)
hp = {n: W.s16(e.peek16(P(n) + 0x1C)) for n in en}; live = {}; hits = {}
for f in range(N):
    e.step(['X' if sl == 1 else 'B'] if f < hold else [])
    now = {n for n in range(252) if u32(P(n) + 4) == 0x06021FD4}
    for n in now - set(live): live[n] = f; print('  f=%d 爆発 %d 番 (%.0f, %.0f)' % (f, n, W.s16(e.peek16(P(n) + 32))/16, W.s16(e.peek16(P(n) + 34))/16))
    for n in set(live) - now: print('  f=%d 爆発 %d 番 終わり（%d f）' % (f, n, f - live.pop(n)))
    for n in en:
        q = W.s16(e.peek16(P(n) + 0x1C))
        if q != hp[n]: hits.setdefault(n, []).append((f, hp[n] - q)); hp[n] = q
print(W.N[str(k)], '残り', W.slot(sl)[4], '減り（敵の番号：装甲、[f, 減り]）')
for n, h in hits.items(): print('  %d 番 装甲 %d (%.0f, %.0f)：' % (n, e.peek16(P(n) + 0x1E), W.s16(e.peek16(P(n) + 32))/16, W.s16(e.peek16(P(n) + 34))/16), h)
