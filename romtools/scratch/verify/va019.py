# ステージ1 の大型機の場面（st_boss_real）に居る処理 $82:A019 の物（耐久 72）を追い、E70F（表 $83:932A）の式を当てる（検証 104）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
def e70f(v,p,t,tw,aw):
    if p==t and 0<=v<1: return 0.0
    if p<t: return v+(aw if v<0 else tw)
    return v-(aw if v>=0 else tw)
e=Emu('v'); e.load(open(D+sys.argv[2],'rb').read()); cnt=collections.Counter(); log=[]; mx=[0,0]; bad=[]
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]
    bs={b:(v32(r0,b,0x18),v32(r0,b,0x1C),s16(rd(r0,b+0x22)),s16(rd(r0,b+0x26))) for b in range(0x600,0x1A00,2) if rd(r0,b)==0xA019 and rd(r0,b+2)==0x8283}
    e.step([]); r=e.ram()[0x7e0000]
    for b,(vx,vy,x,y) in bs.items():
        if rd(r,b)!=0xA019: cnt['switch %04X'%rd(r,b)]+=1; continue
        tx,ty=s16(rd(r,b+0x36)),s16(rd(r,b+0x38)); nx,ny=v32(r,b,0x18),v32(r,b,0x1C)
        if nx==vx and ny==vy and f%60: continue
        px=e70f(vx,x,tx,0x0A00/65536,0x2000/65536); py=e70f(vy,y,ty,0x0500/65536,0x1000/65536)
        ok=(abs(nx-px)<0.002,abs(ny-py)<0.002); cnt[ok]+=1; mx=[max(mx[0],abs(nx)),max(mx[1],abs(ny))]
        if not all(ok) and len(bad)<6: bad.append((f,hex(b),round(vx,3),x,tx,round(nx,3),round(px,3),'|',round(vy,3),y,ty,round(ny,3),round(py,3)))
        if f%100==0: log.append((f,hex(b),x,y,tx,ty,rd(r,b+0x0A),'%04X'%rd(r,b+0x12)))
print(dict(cnt),'vmax',mx); [print(x) for x in bad]; [print(x) for x in log[:14]]
# 2 回目：目標の縦（＋38）が変わった f の ＋12 と、新しい目標（画面の縦）
e.load(open(D+sys.argv[2],'rb').read()); last={}; ch=collections.Counter(); ys=[]
for f in range(int(sys.argv[1])):
    e.step([]); r=e.ram()[0x7e0000]
    for b in (0x1578,0x15B2):
        if rd(r,b)!=0xA019: continue
        t=rd(r,b+0x38)
        if b in last and t!=last[b]: ch['%02X'%(rd(r,b+0x12)&0xFF)]+=1; ys.append(t)
        last[b]=t
print('+12 at pick',dict(ch)); print('target y min/max',min(ys),max(ys),len(ys))
