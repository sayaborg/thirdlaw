import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
import warnings; warnings.filterwarnings('ignore')
from emu import *
e=Emu('v'); mem=e.data.memory
def R(): return e.ram()[0x7e0000]
def rd(r,a): return r[a]|(r[a+1]<<8)
def w16(a,v): mem.assign(0x7e0000+a,'<u2',int(v)&0xffff)
e.load(open('st_v2.bin','rb').read()); e.run(30)
r=R(); print('weapon', rd(r,0x1f0), 'own', [rd(r,0x66+2*i) for i in range(7)], 'lvl?', rd(r,0x1ec), rd(r,0x1ee), '1974', rd(r,0x1974), '2A?', hex(rd(r,0x2a)))
