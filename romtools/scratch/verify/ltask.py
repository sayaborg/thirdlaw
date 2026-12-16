import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
for st in sys.argv[1:]:
    e.load(open(S+st,'rb').read()); seen=collections.OrderedDict()
    for f in range(1500):
        e.step([]); r=blk(); t=struct.unpack_from('>I',r,0x8000)[0]
        seen.setdefault(t,f)
    r=blk(); print(st,[(hex(k),v) for k,v in seen.items()],'f804C',struct.unpack_from('>H',r,0x804C)[0],'b750',struct.unpack_from('>H',r,0xb750)[0],'b74e',struct.unpack_from('>H',r,0xb74e)[0])
