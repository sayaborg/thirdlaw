# ヴァルケン：盾（R）を押し続け、自機の処理が盾 $82:89CD の f だけ、敵の弾（処理の番地）を自機へ重ねて、傷が入るかを数える（検証 523 章）。使い方：python3 -W ignore romtools/scratch/verify/vshieldstop.py 処理,… 状態 [ボタン]（FORCE=1 で盾の状態を書きこむ）
import os, sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); H = [int(x, 16) for x in sys.argv[1].split(',')]; st = sys.argv[2]; key = sys.argv[3].split(',') if len(sys.argv) > 3 else ['R']; A = e.data.memory
e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); C = collections.Counter(); P = collections.Counter(); wait = 0
for f in range(2400):
    m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; me = W(0x14CA); P['%04X' % me] += 1
    A.assign(0x7E14D4, '<u2', 200); t = next((a for a in range(0x854, 0x1580, 2) if W(a) in H and W(a + 2) >> 8 == 0x82), None) if not wait else None
    if t:
        for o in (0x22, 0x26): A.assign(0x7E0000 + t + o, '<i2', S(0x14CA + o))
        h = W(t); wait = 30
        if os.environ.get('FORCE'): A.assign(0x7E14CA, '<u2', 0x89CD)  # 盾の状態を書きこむ（入れない場面で、弾の側の決まりだけを見る）
        e.step(key); m = bytes(e.ram()[0x7E0000]); C['%04X 自機 %04X 傷 %d %s' % (h, W(0x14CA), 200 - S(0x14D4), '消えた' if W(t) != h else '残る')] += 1
    else: e.step(key); wait = max(0, wait - 1)
print(st, '自機の処理', P.most_common(4)); [print('  ', k, '×%d' % n) for k, n in C.most_common(8)]
