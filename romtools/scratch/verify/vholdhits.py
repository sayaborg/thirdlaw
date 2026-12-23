# ヴァルケン：自機の耐久の保ち方で、傷の回数と「傷のあとの無敵」$196A が変わるかを見る（検証 416 章）。同じ状態・同じ操作で、保ち方だけ変える
#  毎f：毎 f 256 を書く／始めに 1 度 30000 を書いて触らない／減って 100 を切った時だけ 256 に戻す。傷は、書いた値からの減りで数える
# 使い方：python3 -W ignore romtools/scratch/verify/vholdhits.py f数 状態 …
import sys, random; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); N = int(sys.argv[1]); K = [['RIGHT'], ['RIGHT', 'B'], ['Y'], ['LEFT'], ['Y', 'RIGHT'], []]; W = lambda v: e.data.memory.assign(0x7E14D4, '<u2', v)
for st in sys.argv[2:]:
    for how in ('毎f 256', '毎f 232', '毎f 506', '1 度 30000', '100 を切ったら 256'):
        e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); rnd = random.Random(7); hits = tot = inv = 0; k = []; F = []; last = None
        if how.startswith('1'): W(30000 if how[2] == '度' else 256)
        for f in range(N):
            if f % 25 == 0: k = rnd.choice(K)
            r = e.ram()[0x7E0000]; h = int(r[0x14D4]) | int(r[0x14D5]) << 8
            if how.startswith('毎f'): W(int(how[3:])); h = int(how[3:])
            elif how.startswith('100') and h < 100: W(256); h = 256
            e.step(k); r = e.ram()[0x7E0000]; n = int(r[0x14D4]) | int(r[0x14D5]) << 8; i = int(r[0x196A])
            if f > 5 and n < h: hits += 1; tot += h - n; F.append(f)
            inv += i > 0
        print(st, how, '傷の f', hits, '減りの合計', tot, '無敵の f', inv, '始めの傷', F[:10], flush=True)
