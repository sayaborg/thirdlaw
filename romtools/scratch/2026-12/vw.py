import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
import warnings; warnings.filterwarnings('ignore')
from emu import *
e=Emu('v'); mem=e.data.memory
def R(): return e.ram()[0x7e0000]
def rd(r,a): return r[a]|(r[a+1]<<8)
def w16(a,v): mem.assign(0x7e0000+a,'<u2',int(v)&0xffff)
e.load(open('st_v2.bin','rb').read()); e.run(30)
r=R(); print('weapon', rd(r,0x1f0), 'own', [rd(r,0x66+2*i) for i in range(7)], 'lvl?', rd(r,0x1ec), rd(r,0x1ee), '1974', rd(r,0x1974), '2A?', hex(rd(r,0x2a)))
for i in range(5): w16(0x66+2*i,1)
def bullets(r): return [(hex(a), hex(rd(r,a)), 'art', hex(rd(r,a+6)), 'pow', rd(r,a+0xa), 'v', [ (rd(r,a+o)^0x8000)-0x8000 for o in (0x18,0x1a,0x1c,0x1e)]) for a in range(0x112a,0x1286,0x3a) if rd(r,a)]
for btn in ('R','R','R','R','R'):
    e.run(5,[btn]); e.run(20); r=R(); print('== weapon', rd(r,0x1f0))
    seen=set(); cnt=0
    for f in range(90):
        e.step(['Y']); r=R()
        for b in bullets(r):
            if b[0] not in seen: seen.add(b[0]); cnt+=1
            if f in (10,): print('  ', b)
    print('  slots used', cnt)
    e.run(60)
