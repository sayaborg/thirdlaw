"""検証 265：任務 1 の台本の段 $06038CF8（中心 ≥ 0x1AB00＝世界の横 5808 px）が敵の枠 81〜112 の物＋50 に 1 を書くこと、
そのあと敵がどう動くか（向き・遠くで消える）を実で見る。引数：状態 フレーム数。自機は右へ歩いて撃つ（耐久は毎 f 戻す）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
OT = 0x06018824
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def S16(a): v = e.peek16(a); return v - 65536 if v & 0x8000 else v
W.load(sys.argv[1]); e.run(1)
N = int(sys.argv[2]); prev = None; seen = {}
for f in range(N):
    W16(0x060189A8, 700)
    e.step(['RIGHT'] + (['B'] if f % 2 == 0 else []))
    live = [k for k in range(81, 113) if L32(OT + 120 * k + 4)]
    flag = [k for k in live if e.peek8(OT + 120 * k + 50) & 1]
    s = (hex(L32(0x0601FDB8)), e.peek8(0x06018A58), len(live), len(flag))
    if s != prev or f % 300 == 0:
        info = [(k, e.peek8(OT + 120 * k + 14) & 1, S16(OT + 120 * k + 32) // 16 - 1024) for k in flag[:6]]
        print(f, 'step', s[0], 'msg', s[1], 'cx', L32(0x0602F954) / 16 - 1024, 'live', s[2], 'flag', s[3], 'flagged(k,facing,relx)', info)
    for k in flag:
        seen.setdefault(k, [f, None])
    for k in list(seen):
        if seen[k][1] is None and not L32(OT + 120 * k + 4): seen[k][1] = f
    prev = s
print('flagged objects [first f, gone f]:', seen)
