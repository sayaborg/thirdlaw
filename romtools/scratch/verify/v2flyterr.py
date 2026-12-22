# ヴァルケン ステージ2：飛ぶ敵（種類 $1E・$20＝$82:AC4F〜、$22＝$82:ACB9〜、$28＝$82:AD80〜AF60）が、実機で地形のますの中を通るかを数える（検証 385 章）
#  物の中心（画面 ＋22・＋26 ＋ 送り $01C0・$01C2）のます（$7F2B92・$7F1312 → 属性 $7F1112 のビット 7）を毎 f 見る。使い方：python3 … f 数 押すキー 状態…
import sys, struct, os; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); N = int(sys.argv[1]); K = [k for k in sys.argv[2].split('+') if k != '-']
for st in sys.argv[3:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); T = {}; seq = {}
    for f in range(N):
        e.data.memory.assign(0x7E0000 + 0x14D4, '|u1', 200); e.step(K); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        cx, cy, w = S(0x1C0), S(0x1C2), (W(0x1A40) & 255) * 16
        for s in range(0x0600, 0x1A00, 2):
            if W(s + 2) not in (0x8283, 0x8483): continue
            h = W(s)
            if not (0xAC4F <= h < 0xAF60): continue
            x, y = S(s + 0x22), S(s + 0x26); X, Y = x + cx, y + cy
            if not (0 <= x < 256 and 0 <= y < 224 and 0 <= X < w * 16 and Y >= 0): continue
            i = (Y >> 4) * w + (X >> 4); t = m[0x12B92 + i] | (m[0x11312 + (i >> 3)] >> (7 - (i & 7)) & 1) << 8; sol = m[0x11112 + t] >> 7 if t < 512 else 0
            q = T.setdefault('%04X' % h, [0, 0, 0]); q[0] += 1; q[1] += sol
            u = seq.get(s, 0); u = u + 1 if sol else 0; seq[s] = u; q[2] = max(q[2], u)
    print(st, '場面', S(0x19D0), '送り', cx, cy, {k: '画面の中 %d f・地形の中 %d f・続き %d f' % tuple(v) for k, v in sorted(T.items())})
