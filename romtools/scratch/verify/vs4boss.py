# 場面 4 の大型機（本体 4000・腕 1000）の物を探し、処理・組・速さを記録する（検証 101）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
def objs(r): return [b for b in range(0x600,0x1A00,2) if rd(r,b+2) in (0x8283,0x8483) and rd(r,b+0x0A) in range(1,4001) and rd(r,b)>=0x8000]
e=Emu('v')
if __name__=='__main__':
  for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); hs=collections.Counter()
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([])
        r=e.ram()[0x7e0000]
        for b in objs(r):
            if rd(r,b+0x0A)>=900: hs[('%04X'%b,'%04X'%rd(r,b),'%04X'%rd(r,b+0x2A),rd(r,b+0x0A))]+=1
    print(st,'grav',rd(r,0x1958),sorted(hs.items())[:20])
# 2 回目：本体の次の f の速さを当てる。C709（寄る）＝E6AF（v←(v+差/32)/2）、C6EA（離れる）＝E70F（表 $83:B0B4）
def e70f(v,p,t,tw,aw):
    if p==t and 0<=v<1: return 0.0          # $82:E717：位置が目標と同じで、速さの整数部（＋1E）が 0 なら止める
    if p<t: return v+(aw if v<0 else tw)
    return v-(aw if v>=0 else tw)            # 同じ位置でも整数部が 0 でなければ「目標より先」の側（BPL）
def run2(st,n):
    e.load(open(D+st,'rb').read()); cnt=collections.Counter(); bad=[]
    s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
    for f in range(n):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; b=0x15B2; h0=rd(r0,b); vx,vy,x,y=v32(r0,b,0x18),v32(r0,b,0x1C),rd(r0,b+0x22),rd(r0,b+0x26)
        e.step([]); r=e.ram()[0x7e0000]; h=rd(r,b)
        if h!=h0 or h not in (0xC6EA,0xC709): cnt[('switch','%04X'%h0,'%04X'%h)]+=1; continue
        tx,ty=rd(r,b+0x36),rd(r,b+0x38)
        if h==0xC709: px=(vx+s16(tx-x)/32)/2; py=(vy+s16(ty-y)/32)/2
        else: px=e70f(vx,s16(x),s16(tx),0x1800/65536,0x3800/65536); py=e70f(vy,s16(y),s16(ty),0x1800/65536,0x6000/65536)
        nx,ny=v32(r,b,0x18),v32(r,b,0x1C)
        ok=(abs(nx-px)<0.002, abs(ny-py)<0.002); cnt[('%04X'%h,)+ok]+=1
        if not all(ok) and len(bad)<6: bad.append((f,'%04X'%h,round(vx,3),x,tx,round(nx,3),round(px,3),'|',round(vy,3),y,ty,round(ny,3),round(py,3)))
    return cnt,bad
if __name__=='__main__' and len(sys.argv)>2:
    c,bd=run2(sys.argv[2],int(sys.argv[1])); print(sorted(c.items(),key=str)); [print(x) for x in bd]
# 3 回目：本体・腕の、処理ごとの速さの最大
def run3(st,n):
    e.load(open(D+st,'rb').read()); mx=collections.defaultdict(float)
    for f in range(n):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
        for b in (0x1578,0x15B2):
            h='%04X'%rd(r,b); mx[(h,'x')]=max(mx[(h,'x')],abs(v32(r,b,0x18))); mx[(h,'y')]=max(mx[(h,'y')],abs(v32(r,b,0x1C)))
    return {k:round(v,2) for k,v in sorted(mx.items())}
if __name__=='__main__' and len(sys.argv)>2: print(run3(sys.argv[2],int(sys.argv[1])))
