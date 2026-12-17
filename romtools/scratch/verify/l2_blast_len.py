"""検証 76：爆発の物（動き $06036C04）が出てから消えるまでの拍を数える（実）。点の表（＋20 の番地。$060369E8＝±8、$06036A5C＝±16）ごとに分ける。
  python3 l2_blast_len.py 状態 f"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
OT = 0x06018824
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
W.load(sys.argv[1]); e.run(1)
live = {}; out = {}
def tick(): return e.peek8(0x0601880F)
for f in range(int(sys.argv[2])):
    W16(0x060189A8, 700); t0 = tick(); e.step(['B'] if f % 2 == 0 else []); dt = (tick() - t0) & 255
    for s in range(81, 300):
        a = OT + 120 * s; on = L32(a + 4) == 0x06036C04
        if on and s not in live: live[s] = [f, 0, L32(0x06018800 + 120 * s + 20)]
        if s in live:
            if on: live[s][1] += dt
            else:
                f0, n, k = live.pop(s); out.setdefault(hex(k), []).append(n)
for k, v in out.items(): print('点の表', k, '数', len(v), '拍', sorted(v))
