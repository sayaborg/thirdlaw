"""検証 251：段 21C4 の始めから打撃が出る拍（絵のこま r11+0＝物体 +8、こまの数え r11+7＝物体 +15）。もとは検証 222：試合 3 人目（段 $060A20B4〜）の近くで撃つ段 $060A21C4 と銃 $060A2020 を実機で見る（実）。
  毎 f、3 人目の段（物体 ＋0）、銃の数え r11＋2（物体 ＋10）、新しく出た弾（物体 ＋0 が記録 $06039204 か $060391F0）の
  ＋1（物体 −35：火花の種類）・＋3（物体 −33）・速さ・命を書き、自機の耐久の減りを数える。
  python3 l2duel3hit.py f数 状態 [NEAR]   NEAR を付けると毎 f 自機を相手の横 24 px へ運ぶ。始めに一時停止を START で解く"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load(open(SAVE + sys.argv[2], 'rb').read()); e.run(1)
# 試合の状態は一時停止のまま保存されている（$06018A58 のビット 9）。START を押して解く
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
N = int(sys.argv[1]); near = 'NEAR' in sys.argv[3:]
def foe():
    for k in range(4, 120):
        h = L(OT + 120 * k + 4)
        if 0x060A1CA8 <= h < 0x060A2A00 or 0x060A1CA8 <= L(OT + 120 * k) < 0x060A2A00: return k
k3 = foe(); print('3 人目の物体', k3)
seen = set(); prevst = None; cd = []; hp0 = e.peek16(OT + 120 * 3 + 0x1C); drops = []
for f in range(N):
    b = OT + 120 * k3
    st = L(b); c = e.peek8(b + 10)
    if st != prevst: t0 = f; print(f, '段', hex(st), 'r11+2', c, 'r10+3', e.peek8(b - 33))
    if st & 0xFFFF == 0x21C4: print('   21C4 の', f - t0, '拍目 こま', e.peek8(b + 8), '数え', e.peek8(b + 15))
    prevst = st; cd.append(c)
    for j in range(100, 300):
        o = OT + 120 * j; r = L(o)
        if r in (0x06039204, 0x060391F0) and L(o + 4) in (0x06035374, 0x06035380):
            if j not in seen:
                seen.add(j)
                print(f, '弾', '段の', f - t0, '拍目', j, hex(r), '+1', e.peek8(o - 35), '+3', e.peek8(o - 33), '速さ', s16(e.peek16(o + 16)) / 16, s16(e.peek16(o + 18)) / 16, '命', e.peek16(o - 20))
        elif j in seen: seen.discard(j)
    hp = e.peek16(OT + 120 * 3 + 0x1C)
    if hp < hp0: drops.append((f, hp0 - hp))
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255); hp0 = 700
    if near:
        fx = e.peek16(b + 0x20); e.poke8(OT + 120 * 3 + 0x20, ((fx + 24 * 16) >> 8) & 255); e.poke8(OT + 120 * 3 + 0x21, (fx + 24 * 16) & 255)
    k = []
    if 'DASH' in sys.argv[3:] and st & 0xFFFF == 0x2308:   # 検証 256：滑る段の間は自機を相手の進む側 50 px へ運ぶ
        vx = s16(e.peek16(b + 16)); fx = e.peek16(b + 0x20) + (50 * 16 if vx >= 0 else -50 * 16)
        e.poke8(OT + 120 * 3 + 0x20, (fx >> 8) & 255); e.poke8(OT + 120 * 3 + 0x21, fx & 255)
    if 'APPROACH' in sys.argv[3:]:   # 検証 256：相手が 100 px より遠ければ相手の方へ歩く（滑る段から近くの打撃へ入る分かれ r10+3＝2 を出すため）
        dx = s16(e.peek16(b + 0x20)) - s16(e.peek16(OT + 120 * 3 + 0x20))
        k = ['RIGHT'] if dx > 100 * 16 else ['LEFT'] if dx < -100 * 16 else []
    e.step(k)
import collections
print('r11+2 の値', sorted(collections.Counter(cd).items())[:12], '…')
print('自機の減り', drops[:30], len(drops))
print('会話', hex(e.peek16(0x06018A58)))
