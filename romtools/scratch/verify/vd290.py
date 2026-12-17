# 場面 5 の処理 $82:D290（+28＝$FFFE の物が $82:D503 で入る）を探し、E70F（表 $83:BF51）→ E6AF の式を当てる（検証 103）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v')
for st in [a for a in sys.argv[2:] if a.endswith(".bin")]:
    e.load(open(D+st,'rb').read()); hs=collections.Counter(); first={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x600,0x1A00,2):
            h=rd(r,b)
            if rd(r,b+2)==0x8283 and 0xD200<=h<0xD600:
                hs['%04X'%h]+=1; first.setdefault('%04X'%h,(f,rd(r,0x19C2),'%04X'%rd(r,b+0x28),'%04X'%rd(r,0x7E),'%04X'%rd(r,0x7C)))
    print(st,dict(hs),first)
# 2 回目：場面 5 の敵 3 機の処理のうつりかわり（枠ごと）
if len(sys.argv)>2 and sys.argv[2]=='st_s5_play.bin':
    e.load(open(D+'st_s5_play.bin','rb').read()); last={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x1578,0x1800,0x3A):
            k=(rd(r,b),rd(r,b+2))
            if last.get(b)!=k: print(f,'clock',rd(r,0x19C2),hex(b),'%04X %04X'%k,'+0A',rd(r,b+0x0A),'+12 %04X'%rd(r,b+0x12),'+28 %04X'%rd(r,b+0x28)); last[b]=k
# 3 回目：A を時々押して会話を進め（時計が止まらないように）、+28＝$FFFE の機体の $82:D290 の f で、E70F（表 $83:BF51）→ E6AF を当てる
def e70f(v,p,t,tw,aw):
    if p==t and 0<=v<1: return 0.0
    if p<t: return v+(aw if v<0 else tw)
    return v-(aw if v>=0 else tw)
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
if len(sys.argv)>2 and sys.argv[2]=='seek':
    e.load(open(D+'st_s5_play.bin','rb').read()); cnt=collections.Counter(); b=0x15B2; tr=[]; mx=[0,0]; bad=[]
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; h0=rd(r0,b); vx,vy,x,y=v32(r0,b,0x18),v32(r0,b,0x1C),rd(r0,b+0x22),rd(r0,b+0x26)
        e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]; h=rd(r,b)
        if h!=h0: tr.append((f,rd(r,0x19C2),'%04X->%04X'%(h0,h),'7E',rd(r,0x7E),'7A',s16(rd(r,0x7A)),'7C',s16(rd(r,0x7C))))
        if h0!=0xD290 or h!=0xD290: continue
        tx,ty=rd(r,b+0x36),rd(r,b+0x38)
        px,py=vx,vy
        if rd(r0,0x7E) and s16(rd(r0,0x7C))>=0x90:   # $82:D29A：母艦の印 $007E が立ち、$007C≧$90 のときだけ E70F（表 $83:BF51）を先に
            px=e70f(vx,s16(x),s16(tx),0x500/65536,0x1200/65536); py=e70f(vy,s16(y),s16(ty),0x500/65536,0x1800/65536); cnt['e70f']+=1
        px=(px+s16(tx-x)/32)/2; py=(py+s16(ty-y)/32)/2
        nx,ny=v32(r,b,0x18),v32(r,b,0x1C); mx=[max(mx[0],abs(nx)),max(mx[1],abs(ny))]
        if nx==vx and ny==vy: cnt['still']+=1; continue   # 物が動かなかった f（処理が走っていない）
        cnt[(abs(nx-px)<0.002,abs(ny-py)<0.002)]+=1
        if abs(ny-py)>=0.002 and len(bad)<8: bad.append((f,round(vy,4),y,ty,round(ny,4),round(py,4)))
    print(tr); print(bad); print('D290 match',dict(cnt),'vmax',mx)
# 4 回目：A を時々押して、3 機それぞれの処理のうつりかわり
if len(sys.argv)>2 and sys.argv[2]=='all':
    e.load(open(D+'st_s5_play.bin','rb').read()); last={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]
        for b in (0x1578,0x15B2,0x15EC):
            k=rd(r,b)
            if last.get(b)!=k: print(f,'clock',rd(r,0x19C2),hex(b),'%04X'%k,'+28 %04X'%rd(r,b+0x28)); last[b]=k
