import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open(sys.argv[1],'rb').read()); e.run(1)
r=bytearray(e.ram()[:0x200000]); r[0::2],r[1::2]=r[1::2],r[0::2]; open(sys.argv[2],'wb').write(bytes(r))
