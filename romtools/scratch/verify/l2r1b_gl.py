# レイノス2：歩く機体の別種 $060A2BB4（物の r10＋1・2・6＝発数・待つ・曲がる間）が出ている状態を探し、その時の難しさ $002FFC00 と並べる
import sys,struct,os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); D='/home/claude/rom/saturn_save/'
for st in sorted(os.listdir(D)):
    if not st.endswith('.st'): continue
    try: e.load(open(D+st,'rb').read()); e.run(1)
    except Exception as x: continue
    r=bytearray(e.ram()[0:0x200000]); r[0::2],r[1::2]=r[1::2],r[0::2]
    gl=r[0xFFC00]; hit=[]
    for k in range(1,113):
        a=0x100000+OT+120*k-0x06000000; mv=struct.unpack_from('>I',r,a+4)[0]
        if 0x060A2C74<=mv<0x060A38C8 and struct.unpack_from('>H',r,a+0x1C)[0] in range(1,301):
            hit.append((k,'%08X'%mv))
    if hit: print(st,'難しさ',gl,hit[:4])
