# レイノス2：START の画面の設定を替えると、主記憶のどこが替わるか（検証 637 章）。使い方：python3 -W ignore romtools/scratch/verify/l2pauseopt.py "START RIGHT DOWN B" [画面.png（リポジトリの外）]
import sys; sys.path.insert(0,'romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m1_12000.st','rb').read()); e.run(30)
def opt(): return [e.peek8(0x60FB7E0+k) for k in range(16)],[[e.peek8(0x60FB600+64*n+k) for k in (0,6,7)] for n in range(6)]
def press(k): e.run(6,[k]); e.run(50)
print(opt())
for k in sys.argv[1].split(): press(k); print(k,opt())
if len(sys.argv) > 2: e.img().convert("RGB").save(sys.argv[2])
