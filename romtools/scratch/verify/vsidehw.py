# ヴァルケン：状態ごとに、実機の画面を撮り、その時の場面・カメラ・自機の地図の px を書く（検証 415 章。試作の side_proto.js が同じ所に自機を置いて撮る）
# 使い方：python3 -W ignore romtools/scratch/verify/vsidehw.py 出す所 状態[,状態…] [進める f]    画面は /tmp にだけ置く
import sys, struct; sys.path[:0] = ['romtools']
from PIL import Image
from emu import Emu
e = Emu('v'); out = sys.argv[1]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 8
for st in sys.argv[2].split(','):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
    for f in range(N): e.data.memory.assign(0x7E14D4, '<u2', 232); e.step([])
    m = bytes(e.ram()[0x7E0000]); S = lambda a: struct.unpack_from('<h', m, a)[0]; cx, cy = S(0x1C0), S(0x1C2); px, py = S(0x14CA + 0x22), S(0x14CA + 0x26)
    Image.fromarray(e.em.get_screen()[:224, :256]).save('%s/%s_hw.png' % (out, st)); print(st, '場面', m[0x19D0], 'カメラ', cx, cy, '通し', S(0x19CC), S(0x19CE), '自機の画面', px, py, '自機の地図', cx + px, cy + py)
