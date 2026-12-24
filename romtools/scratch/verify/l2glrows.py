# レイノス2 の実機：難しさ GL（$002FFC00）を書いて同じ入力で進み、配置の行（命令 −9 の付いた物）が GL で増えるかを、出た敵の数と所で比べる（検証 609 章）
# 使い方：python3 l2glrows.py 状態.st GL [f 数 1200]
import sys, struct, warnings, ctypes as C; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
from saturn_emu import Sat
st, GL, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 1200
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1); OT = 0x06018824; old = {}; f = T = 0; tk = 0; out = []
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
while f < N and T < 3 * N:
    T += 1; C.memmove(e.L.retro_get_memory_data(2) + ((0x002FFC00 - 0x00200000) ^ 1), bytes([GL]), 1); e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    e.step((['A'] if T % 16 < 4 else []) if tk else ['RIGHT'] + (['A'] if f % 90 < 20 else [])); b = mem()
    W = lambda a: struct.unpack_from('>H', b, a - 0x6000000)[0]; L = lambda a: struct.unpack_from('>I', b, a - 0x6000000)[0]; k = W(0x6018A58); tk = k >> 8 and k & 1
    if tk: continue
    f += 1; S = {}
    for n in range(81, 113):
        h = L(OT + 120 * n + 4)
        if 0x060A0000 <= h < 0x060B0000:
            S[n] = 1
            if n not in old: out.append((f, n, '%X' % h, round(L(0x60189FC) / 16 + W(OT + 120 * n + 0x20) / 16 - 1024), round(W(0x6018A02) / 16 + W(OT + 120 * n + 0x22) / 16 - 1024)))
    old = S
print(st, 'GL', GL, '自機の終わり', L(0x60189FC) / 16, '出た敵', len(out)); [print('  ', *o) for o in out if o[1] >= 95]
