"""ヴァルケンの自機が、立った所から歩く・走る（A）時の、15・30・60・90 f の横の進み [px] と速さ [px/f]。開発版は startrun_proto.js。使い方：python3 vstart.py [状態 …]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'
for st in sys.argv[1:] or ('st_sc12_play', 'st_after11b', 'st_sc14_play'):
    for name, keys in (('歩く', ['RIGHT']), ('走る', ['RIGHT', 'A'])):
        e.load(open(S + st + '.bin', 'rb').read()); x = 0; T = []
        for f in range(150):
            e.data.memory.assign(0x7E14D4, '<u2', 384); talk = struct.unpack_from('<h', bytes(e.ram()[0x7E0000]), 0x1B7A)[0]
            e.step((['A'] if f % 16 < 3 else []) if talk else [] if f < 60 else keys); m = bytes(e.ram()[0x7E0000]); v = struct.unpack_from('<h', m, 0x14E3)[0] / 256
            if f >= 60: x += v
            if f - 59 in (15, 30, 60, 90): T.append('%d f %.0f px（%.2f）' % (f - 59, x, v))
        print(st, name, *T)
