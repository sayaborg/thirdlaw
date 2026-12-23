# ヴァルケン：32×32 px の大きい OBJ（送る前の表 $049C、大きさの印 $069C）を、どの物の処理が出しているかを数える（検証 392 章）。使い方：python3 -W ignore … [f 数 90] [状態の名前の頭 …]
#  語が同じ：物の ＋06 の駒の番号が OBJ と同じで、位置の差が 40 px 以内。近い：同じ語の物が無く、いちばん近い物。
import sys, struct, glob, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
N = int(sys.argv[1]) if len(sys.argv) > 1 else 90; pre = sys.argv[2:] or ['']; e = Emu('v'); R = {}
for p in sorted(glob.glob('assets/original/romdata/states/st_s*.bin')):
    b = os.path.basename(p)[:-4]
    if not any(b.startswith('st_' + q) for q in pre): continue
    e.load(open(p, 'rb').read())
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '|u1', 250); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step(['RIGHT', 'Y'] if f // 20 % 2 else ['Y']); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        O = [(s, W(s), S(s + 0x22), S(s + 0x26), W(s + 6)) for s in range(0x600, 0x1A00, 2) if W(s + 2) in (0x8283, 0x8483) and W(s) > 0x7FFF]
        for i in range(128):
            hi = m[0x69C + i // 4] >> 2 * (i & 3) & 3; x, y, w = m[0x49C + 4 * i], m[0x49D + 4 * i], W(0x49E + 4 * i)
            if not hi & 2 or 224 <= y < 0xF0: continue
            x -= 256 * (hi & 1); y -= 256 * (y >= 0xF0); c = sorted((abs(o[2] - x - 16) + abs(o[3] - y - 16), o) for o in O if abs(o[2] - x - 16) < 40 and abs(o[3] - y - 16) < 40); same = [q for q in c if (q[1][4] ^ w) & 0x1FF == 0]
            k = ('語が同じ' if same else '近い', '%04X' % (same or c)[0][1][1]) if c else ('不明', '-'); r = R.setdefault(k, [0, set(), set()]); r[0] += 1; r[1].add(b); r[2].add('%03X' % (w & 0x1FF))
for k, (n, st, t) in sorted(R.items(), key=lambda q: (q[0][0], -q[1][0])): print(*k, n, '駒', sorted(t)[:14], '状態', len(st), sorted(st)[:3])
