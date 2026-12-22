"""検証 362：ヴァルケンの敵を 1 つ倒して（耐久に −1 を書く）、得点 $01F2:$01F4 と、箱までの残り $19F0 が動くかを見る（実）。
  使い方：python3 vkillscore.py 状態 処理(16 進,で幾つでも) f [KEY=…]。その処理の物が画面に出たら倒す。3 回まで。処理に all と書くと、出てきた物を処理ごとに 1 回ずつ倒す"""
import os, sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read()); ALL = sys.argv[2] == 'all'; H = [] if ALL else [int(x, 16) for x in sys.argv[2].split(',')]; KEY = os.environ.get('KEY', '').split()
def U(a): return struct.unpack_from('<H', r, a)[0]
def S(a): return struct.unpack_from('<h', r, a)[0]
def put(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
t = None; n = 0; stuck = 0; clk = None; done = set()
for f in range(int(sys.argv[3])):
    put(0x14D4, 0x100); e.step(['A'] if stuck % 20 > 10 else KEY); r = e.ram()[0x7E0000]; stuck = stuck + 1 if U(0x19C2) == clk else 0; clk = U(0x19C2)
    if t is None:
        for s in range(0x600, 0x1A00, 2):
            if (U(s) in H or ALL and s >= 0x1400 and s != 0x14CA and 0 < S(s + 10) < 12000 and U(s + 0x14) < 256) and U(s + 2) in (0x8283, 0x8483) and 0 < S(s + 0x22) < 256 and 0 < S(s + 0x26) < 224 and (ALL and U(s) or (s, U(s))) not in done:
                put(s + 10, 0xFFFF); t = f; b = (U(0x1F2), U(0x1F4), S(0x19F0)); w = '%04X 処理 %04X 点 %X 位置 %d %d' % (s, U(s), U(s + 12), S(s + 0x22), S(s + 0x26)); done.add(U(s) if ALL else (s, U(s))); break
    elif f - t == 12:
        print(sys.argv[1], '枠', w, '→ 12 f 後の処理 %04X' % U(int(w[:4], 16)), '得点 %X%04X → %X%04X' % (b[0], b[1], U(0x1F2), U(0x1F4)), '箱まで %d → %d' % (b[2], S(0x19F0))); t = None; n += 1
        if n == (99 if ALL else 3): break
if not n: print(sys.argv[1], sys.argv[2], '出てこない')
