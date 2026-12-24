# レイノス2 任務 2 の実機：自機を鍵の線の上下へ動かし（縦を書く）、置き場の組が何度も処理されて、命令 −1 の付いた飛ぶ敵（種類 16 ＝ $060A862C）が何度も出るかを見る（検証 608.2）
# 使い方：python3 l2repeat.py [横 px] [縦の始め 縦の終わり（地図の px）] [f 数 480]
import sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
from saturn_emu import Sat
X, Y0, Y1, N = (list(map(int, sys.argv[1:])) + [2750, 680, 780, 480][len(sys.argv) - 1:])
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m2_top.st', 'rb').read()); e.run(1); OT = 0x06018824; old = set(); n = 0
for f in range(N):
    y = int((Y0 + (Y1 - Y0) * abs(f % 120 - 60) / 60) * 16); e.poke8(0x06018A02, y >> 8 & 255); e.poke8(0x06018A03, y & 255)
    for i, b in enumerate(struct.pack('>I', X * 16)): e.poke8(0x060189FC + i, b)
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([]); b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]
    W = lambda a: struct.unpack_from('>H', b, a - 0x6000000)[0]; L = lambda a: struct.unpack_from('>I', b, a - 0x6000000)[0]
    S = {k for k in range(81, 113) if 0x60A862C <= L(OT + 120 * k + 4) < 0x60A8F20}
    for k in S - old: n += 1; print('f', f, '物', k, '地図', round(L(0x60189FC) / 16 + W(OT + 120 * k + 0x20) / 16 - 1024), round(W(0x6018A02) / 16 + W(OT + 120 * k + 0x22) / 16 - 1024), '自機の縦', round(W(0x6018A02) / 16), '中心', (L(0x0602F954) / 16, L(0x0602F958) / 16), 'いる数', len(S))
    if f % 20 == 0: print('f', f, '自機の縦', y / 16, '中心', L(0x0602F954) / 16, L(0x0602F958) / 16, 'いる数', len(S))
    old = S
print('出た数', n, 'いる数', len(old))
