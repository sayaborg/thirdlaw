# ヴァルケン：ねらう向き $82:E8AA（32 方位）を実機の砲（種類 26 $82:AE00 か、場面 8 の $82:BAC4）で測る（検証 590 章）。自機を砲から決まった角度の所へ毎 f 運び、落ち着いた向き ＋2A を見る。
#  使い方：python3 vaim32.py 状態 処理の番地 始めの角度 終わりの角度 刻み [待つ f]   （角度：右が 0、上が 90）
import sys, math; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v'); st = open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read(); H = int(sys.argv[2], 16); A = range(*map(int, sys.argv[3:6])); N = int(sys.argv[6]) if len(sys.argv) > 6 else 150
W = lambda m, a: m[a] | m[a + 1] << 8; P = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
for d in A:
    e.load(st); r = math.radians(d); got = []; s = None; seen = set()
    for f in range(N + 200):
        m = bytes(e.ram()[0x7E0000])
        if s is None or W(m, s) != H: s = next((q for q in range(0x1578, 0x17BC, 0x3A) if W(m, q) == H), None)
        P(0x14D4, 400)
        if s is not None: x, y = W(m, s + 0x22), W(m, s + 0x26); dx, dy = round(120 * math.cos(r)), round(120 * math.sin(r)); P(0x14EC, x + dx); P(0x14F0, y - dy)
        e.step([]); m = bytes(e.ram()[0x7E0000])
        if s is not None and W(m, s) == H: got.append(W(m, s + 0x2A) & 255)
        if len(got) > N: break
    print(d, '向き', sorted(set(got[-30:])), 'なし' if not got else '', '（四捨五入なら', (round((90 - d) / 11.25) * 8) % 256, '）', flush=True)
