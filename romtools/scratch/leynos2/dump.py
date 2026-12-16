import sys, gzip; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; d=open(st,'rb').read()
if st.endswith('.gz'): d=gzip.decompress(d)
e=Sat(); e.run(2); e.load(d); e.run(int(sys.argv[3]) if len(sys.argv)>3 else 1)
r=bytearray(e.ram()[0x100000:0x200000])
r[0::2],r[1::2]=r[1::2],r[0::2]   # 16 ビットごとの入れかわりを戻す
open(sys.argv[2],'wb').write(bytes(r))
