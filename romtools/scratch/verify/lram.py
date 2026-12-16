import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def rb(a): return int(e.data.memory.extract(0xFF0000+a,'|u1'))
for st in sys.argv[1:]:
    e.load(open(S+st,'rb').read()); e.run(5)
    print(st, ' '.join('%02X'%rb(a) for a in range(0xF0C0,0xF0F0)))
