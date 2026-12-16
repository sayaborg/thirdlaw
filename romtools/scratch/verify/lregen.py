# レイノス：自然回復（$10100）の上限 $8099・倍の旗 $80A8 と、回復が起きるかを面ごとに
import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def rd(a,n=1):
    v=e.data.memory.extract(0xFF0000+(a^1) if n==1 else 0xFF0000+a,'|u1' if n==1 else '>u2'); return v
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
for st in sys.argv[1:]:
    e.load(open(S+st,'rb').read()); r=blk()
    print(st,'HP',r[0xB044],'max$8099',r[0x8099],'dbl$80A8',struct.unpack_from('>H',r,0x80A8)[0],'f$804C',struct.unpack_from('>H',r,0x804C)[0])
    e.data.memory.assign(0xFF0000+0xB044,'|u1',4); ev=[]
    for f in range(1500):
        h=blk()[0xB044]; e.step([]); h2=blk()[0xB044]
        if h2!=h: ev.append((f,h,h2))
    print('  changes',ev[:12])
