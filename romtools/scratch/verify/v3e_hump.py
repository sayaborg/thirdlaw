# 種類 $3E を、実機で好きな所（画面の横,縦,目標の横,縦）に置いて動きを見る。画面の中の地形のますも出す（設計の見直し 94）。リポジトリの根で：python3 romtools/scratch/verify/v3e_hump.py 40,125,200,190
import sys, struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); blob=open('assets/original/romdata/states/st_s3_landed.bin','rb').read(); O=0x15B2
def grid(m):
    S=lambda a:struct.unpack_from('<h',m,a)[0];W=lambda a:struct.unpack_from('<H',m,a)[0]
    cx,cy,w=S(0x1C0),S(0x1C2),(W(0x1A40)&255)*16; print('cam',cx,cy,'w',w)
    for Y in range(cy,cy+224,16):
        r=''
        for X in range(cx-32,cx+300,16):
            i=(Y>>4)*w+(X>>4); t=m[0x12B92+i]|(m[0x11312+(i>>3)]>>(7-(i&7))&1)<<8; a=m[0x11112+t] if t<512 else 0; r+='%02x '%a if a&0x80 else ' . '
        print(Y-cy,r)
def go(x,y,tx,ty,N=60):
    e.load(blob); print('--- 置く',x,y,'目標',tx,ty)
    for f in range(N):
        A=0x7E0000; put=lambda a,v:e.data.memory.assign(A+a,'<i2',v)
        e.data.memory.assign(A+0x14D5,'|u1',1)
        if f==1: put(O+0x22,x);put(O+0x26,y);put(O+0x1A,0);put(O+0x18,0);put(O+0x1C,0);put(O+0x1E,0);put(O+0x12,130)
        if f>=1: put(O+0x36,tx);put(O+0x38,ty)
        m=bytes(e.ram()[A]);S=lambda a:struct.unpack_from('<h',m,a)[0];W=lambda a:struct.unpack_from('<H',m,a)[0]
        if f==0: grid(m)
        if f>1 and (f<6 or f%6==0): print(f,'x',S(O+0x22),'y',S(O+0x26),'vx',round((S(O+0x1A)*65536+W(O+0x18))/65536,3),'vy',round((S(O+0x1E)*65536+W(O+0x1C))/65536,3))
        e.step([])
for a in sys.argv[1:]: go(*map(int,a.split(',')))
