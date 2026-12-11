import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
import warnings; warnings.filterwarnings('ignore'); import glob
from emu import *
e=Emu('l')
def R():
    r=e.ram(); return r[0xff0000]
def w(r,a): a&=0xffff; return (r[a]<<8)|r[a+1]
for f in sorted(glob.glob('st_*.bin')):
    e.load(open(f,'rb').read()); e.step([]); r=R()
    slots=[w(r,0xD056+2*i) for i in range(6)]
    print(f, 'slots', slots, 'sel', w(r,0x8096), 'ammo', [hex(w(r,0xD09A+2*i)) for i in range(6)], 'A/S/B', w(r,0x80A4), w(r,0x80A8), w(r,0x80A6))
