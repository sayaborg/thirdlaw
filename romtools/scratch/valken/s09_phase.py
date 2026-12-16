import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
import struct
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
def w(r,a): return struct.unpack_from('<H',r,a)[0]
prev=None
for f in range(int(sys.argv[2])):
    e.step(['RIGHT'] if sys.argv[3]=='R' else [])
    r=e.ram()[0x7e0000]
    st=(w(r,0x19A0), w(r,0x14EC), w(r,0x14F0), w(r,0x19CC), w(r,0x1BCA))
    if prev is None or st[0]!=prev[0] or f%300==0: print(f, st)
    prev=st
