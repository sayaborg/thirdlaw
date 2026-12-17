# 場面 17 の動く部品 A（$82:DD1D）：表は物の ＋32（$83:C9AC 戻る・待つ、$83:C9B4 突く）。E70F の式を全 f 当てる（検証 106）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
tab=lambda t:[struct.unpack_from('<H',rom,3*0x8000+t-0x8000+i)[0] for i in range(0,8,2)]
def e70f(v,p,t,tw,aw,sym=False):
    if p==t and 0<=v<1: return 0.0
    if p<t: return v+(aw if v<0 else tw)/65536
    if sym and v==0 and p>t: return v-tw/65536      # 試作の形（速さ 0 なら「寄る」）
    return v-(aw if v>=0 else tw)/65536
e=Emu('v'); cnt=collections.Counter(); bad=[]
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read())
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; bs={b:(v32(r0,b,0x18),v32(r0,b,0x1C),s16(rd(r0,b+0x22)),s16(rd(r0,b+0x26))) for b in range(0x600,0x1A00,2) if rd(r0,b) in (0xDD1D,0xDD53) and rd(r0,b+2)==0x8283}
        e.step([]); r=e.ram()[0x7e0000]
        for b,(vx,vy,x,y) in bs.items():
            if rd(r,b) not in (0xDD1D,0xDD53) or rd(r,b+0x0A)>=0x8000: continue
            T=tab(rd(r,b+0x32)); tx,ty=s16(rd(r,b+0x36)),s16(rd(r,b+0x38)); nx,ny=v32(r,b,0x18),v32(r,b,0x1C)
            for sym in (False,True):
                px=e70f(vx,x,tx,T[0],T[1],sym); py=e70f(vy,y,ty,T[2],T[3],sym)
                if x<16 and px<0: px,py=1.0,0.0   # $82:DD64：画面の横 16 より左で左向きなら、横 1・縦 0 にする
                cnt[('sym' if sym else 'rom',abs(nx-px)<0.002 and abs(ny-py)<0.002)]+=1
            if x>=16 and not(abs(nx-e70f(vx,x,tx,T[0],T[1]))<0.002 and abs(ny-e70f(vy,y,ty,T[2],T[3]))<0.002) and len(bad)<5: bad.append((f,'%04X'%rd(r,b+0x32),round(vx,3),x,tx,round(nx,3),'|',round(vy,3),y,ty,round(ny,3)))
print(dict(cnt)); [print(x) for x in bad]
