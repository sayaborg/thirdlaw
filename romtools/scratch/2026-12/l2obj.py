import sys,struct,json,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; m=sys.argv[2]
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
P=json.load(open('/home/claude/thirdlaw/assets/original/romdata/leynos2/place.json'))[m]
hl=sorted((int(h,16),i) for i,h in enumerate(P['handlers']) if i>=8 and h!='6034FB8')
def typ(a):
    t=None
    for h,i in hl:
        if h<=a: t=i
    return t
r=np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes(); H=0x100000
px,py=[struct.unpack('>I',r[H+a:H+a+4])[0]//16 for a in (0x189FC,0x18A00)]
print('self',px,py)
for i in range(0,257):
    a=H+0x18824+i*120; p=struct.unpack('>I',r[a:a+4])[0]
    if p:
        w=lambda o: struct.unpack('>H',r[a+o:a+o+2])[0]
        if 0x060A0000<=p<0x060B0000 or (i<20): print(i,'type',typ(p) if p>=0x060A0000 else '-','%X'%p,'hp',w(0x1C),'rel',(w(0x20)-0x4000)//16,(w(0x22)-0x4000)//16)
if len(sys.argv)>3:
    for k in range(30): e.step([])
    e.img().save(sys.argv[3])
