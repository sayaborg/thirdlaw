# ヴァルケン：敵の当たりの箱（物の ＋8）が空の箱 $8026 になっている処理を、実機の全部の状態で拾う（検証 478 章）。
# 使い方：python3 romtools/scratch/verify/vemptybox.py f数 キー 状態…   環境変数 KILL=1 で、出て 60 f たった敵の耐久を −1 にする
# 出力：処理 空の f 数 空でない f 数 画面の中の f 数（空） 場面 初めの状態・f・横・縦・耐久 前の処理 → 次の処理
import sys, os, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<H', m, a)[0]; S = lambda m, a: struct.unpack_from('<h', m, a)[0]
R = collections.defaultdict(lambda: [0, 0, 0, set(), None, set(), set()])
for s in sys.argv[3:]:
    e.load(open('assets/original/romdata/states/%s.bin' % s, 'rb').read()); on = {}; last = {}
    for f in range(int(sys.argv[1])):
        m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 250)
        for b in range(0x1578, 0x17BD, 0x3A):
            h = W(m, b); ok = h >= 0x8000 and m[b + 3] == 0x82 and m[b + 2] == 0x83
            if ok:
                q = R['%04X' % h]; em = W(m, b + 8) == 0x8026; q[1 - em] += 1; q[3].add(W(m, 0x19D0))
                if em and 0 <= S(m, b + 0x22) < 256 and 0 <= S(m, b + 0x26) < 224: q[2] += 1
                if em and not q[4]: q[4] = (s, f, S(m, b + 0x22), S(m, b + 0x26), S(m, b + 10))
                if last.get(b) not in (None, h): q[5].add('%04X' % last[b]); R['%04X' % last[b]][6].add('%04X' % h)
            last[b] = h if ok else None
            if os.environ.get('KILL'):
                if not h: on.pop(b, None)
                elif 0 < W(m, b + 10) < 32768 and f - on.setdefault(b, f) >= 60: e.data.memory.assign(0x7E0000 + b + 10, '<u2', 0xFFFF)
        e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else [k for k in sys.argv[2].split('+') if k != '-'] + (['Y'] if f % 8 < 4 else []))
for h, q in sorted(R.items()):
    if q[0]: print(h, '空', q[0], '箱', q[1], '画面', q[2], '場面', sorted(q[3]), *q[4], '前', ','.join(sorted(q[5])), '次', ','.join(sorted(q[6])))
