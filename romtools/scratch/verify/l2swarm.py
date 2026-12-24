# レイノス2 の実機：ある処理の範囲の物が敵の枠（物体 81〜112）に何個いるか・自機までの一番近い距離・出た数・消えた数を 60 f ごとに並べる（検証 608 章）。入力は sameplay.py の path と同じ（右と跳びだけ）
# 使い方：python3 l2swarm.py 状態.st 始め番地 終わり番地 [f 数 1800]
import sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
from saturn_emu import Sat
st, A, B = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16); N = int(sys.argv[4]) if len(sys.argv) > 4 else 1800
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1); OT = 0x06018824
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
f = T = 0; tk = 0; last = 700; born = dead = hit = dmg = 0; old = set(); near = 9999
s16 = lambda v: v - 65536 if v > 32767 else v; print('f 個数 出た 消えた 近さpx 当たり 傷 自機')
while f < N and T < 3 * N:
    T += 1; e.step((['A'] if T % 16 < 4 else []) if tk else ['RIGHT'] + (['A'] if f % 90 < 20 else [])); m = mem()
    W = lambda a: struct.unpack_from('>H', m, a - 0x6000000)[0]; L = lambda a: struct.unpack_from('>I', m, a - 0x6000000)[0]; k = W(0x6018A58); tk = k >> 8 and k & 1; hp = W(0x60189A8)
    if tk: last = hp; continue
    f += 1; S = {}
    for n in range(19, 128):
        h = L(OT + 120 * n + 4)
        if A <= h < B: S[n] = (s16(W(OT + 120 * n + 0x20)) / 16 - 1024, s16(W(OT + 120 * n + 0x22)) / 16 - 1024) if 0 else ((W(OT + 120 * n + 0x20)) / 16 - 1024, (W(OT + 120 * n + 0x22)) / 16 - 1024)
    born += len(set(S) - old); dead += len(old - set(S)); old = set(S); near = min([near] + [max(abs(x), abs(y)) for x, y in S.values()])
    if hp < last: hit += 1; dmg += last - hp
    last = hp
    if hp < 400: e.poke8(0x60189A8, 2); e.poke8(0x60189A9, 0xBC); last = 700
    if f % 60 == 0: print(f, len(S), born, dead, round(near), hit, dmg, L(0x60189FC) / 16, W(0x6018A02) / 16); born = dead = hit = dmg = 0; near = 9999
