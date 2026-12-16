# R14（＋04 ＝ $060A0234）の速さ（＋0x10・＋0x12、1/16 px/f）の 1 f ごとの変わり方を、状態 0AB4 の間だけ数える
import sys,collections,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
OT=0x06018824; prev={}; dv=collections.Counter(); mag=collections.Counter(); vmax=collections.Counter(); wait=collections.Counter(); ent={}
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]; H=lambda m,a: struct.unpack_from('>h',m,a-0x06000000)[0]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([]); m=mem()
    for k in range(81,113):
        b=OT+120*k
        if L(m,b+4)!=0x060A0234: continue
        st=L(m,b)&0xFFFF; v=(H(m,b+0x10),H(m,b+0x12))
        p=prev.get(k)
        if p and p[0]==0x0AB4 and st==0x0AB4:
            d=(v[0]-p[1][0],v[1]-p[1][1]); dv[d]+=1; vmax[max(abs(v[0]),abs(v[1]))]+=1
        if p and p[0]!=0x0AB4 and st==0x0AB4: ent[k]=f
        if p and p[0]==0x0AB4 and st!=0x0AB4 and k in ent: wait[f-ent[k]]+=1
        prev[k]=(st,v)
print('Δ速さ（多い順）',dv.most_common(16)); print('|速さ| の大きい方',sorted(vmax.items())[-6:]); print('0AB4 の長さ',sorted(wait.items()))
