import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
import struct
def w(r,a): return struct.unpack_from('<H',r,a)[0]
e=Emu('v')
for key in ([],['LEFT'],['RIGHT']):
    e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc09_late.bin','rb').read())
    xs=[];cs=[]
    for f in range(240):
        e.step(key); r=e.ram()[0x7e0000]; xs.append(w(r,0x14EC)); cs.append(w(r,0x19CC))
    d=[(cs[i+1]-cs[i])%512 for i in range(len(cs)-1)]
    print(key, 'x', xs[0], xs[60], xs[120], xs[239], 'dcam set', sorted(set(d)), 'sum', sum(d))
