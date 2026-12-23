# ヴァルケン：カメラの限り（$19C8 左・$19CA 右・$19C4 上・$19C6 下）と勝手に進む送り方 $19A0 を、全部の状態で始めに読み、進めている間に変わった所を書く（検証 399 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vcamlim.py [何個目から] [何個おき] [f 数 400]
import sys, glob, os; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); i0, st, N = [int(x) for x in (sys.argv[1:] + ['0', '1', '400'][len(sys.argv) - 1:])]
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin'))[i0::st]:
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    last = None; out = []; W = 0
    for f in range(N):
        for a, v in ((0x14D4, 200),): e.data.memory.assign(0x7E0000 + a, '|u1', v)
        e.step(['RIGHT'] if f % 90 < 70 else ['RIGHT', 'B']); r = bytes(e.ram()[0x7E0000]); g = lambda a: r[a] | r[a + 1] << 8
        k = (g(0x19C8), g(0x19CA), g(0x19C4), g(0x19C6), g(0x19A0)); 
        if k != last: out.append((f, k, g(0x19CC), g(0x19CE))); last = k
    if len(out) > 5: out = out[:3] + ['…%d 回…' % (len(out) - 5)] + out[-2:]
    print(os.path.basename(p)[:-4], '（f,(左,右,上,下,型),カメラ横,縦）', *out)
