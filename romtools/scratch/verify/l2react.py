# レイノス2：撃たれた反応の数え（物の r11＋4＝物体 ＋12、＋5＝＋13）を、耐久（＋1C）の減りの大きさと並べる。自機は撃ち続ける。前の f の ＋48 が 0 か否かで分ける
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
def mem():
    b=bytearray(e.ram()[0x100000:0x140000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
o=lambda a: a-0x06000000
prev={}; C=collections.Counter(); keys=sys.argv[3].split('+')
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step(keys if f%2 else keys[1:]); m=mem()
    cur={}
    for k in range(1,113):
        b=OT+120*k
        if struct.unpack_from('>I',m,o(b+4))[0]==0: continue
        cur[k]=(struct.unpack_from('>h',m,o(b+0x1C))[0],m[o(b+12)],m[o(b+13)],struct.unpack_from('>I',m,o(b+4))[0])
        p=prev.get(k)
        if p and p[3]==cur[k][3] and cur[k][0]<p[0]:
            d=p[0]-cur[k][0]; band='>=200' if d>=200 else '>=50' if d>=50 else '1-49'
            C[(band,'前0' if p[1]==0 else '前%d'%p[1],cur[k][1],cur[k][2])]+=1
    prev=cur
for k,v in sorted(C.items()): print(v,k)
