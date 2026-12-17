# 場面 11 の飛ぶボス：処理のうつりかわりと、突進 $82:CF7F の縦（E6D1：vy←(vy+差/32)/2）を当てる（検証 110）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); cnt=collections.Counter(); tr=[]; hs=collections.Counter(); bad=[]
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); last={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; bs={b:(rd(r0,b),v32(r0,b,0x1C),s16(rd(r0,b+0x26))) for b in range(0x600,0x1A00,2) if 0xCE00<=rd(r0,b)<0xD000 and rd(r0,b+2)==0x8283}
        e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]
        for b,(h,vy,y) in bs.items():
            nh=rd(r,b); hs['%04X'%nh]+=1
            if nh!=h: tr.append((st[3:-4],f,hex(b),'%04X->%04X'%(h,nh)))
            if h==nh==0xCF7F:
                ty=s16(rd(r,b+0x38)); ny=v32(r,b,0x1C); ok=abs(ny-(vy+s16(ty-y)/32)/2)<0.002; cnt[ok]+=1
                if not ok and len(bad)<5: bad.append((f,round(vy,3),y,ty,round(ny,3),round((vy+(ty-y)/32)/2,3)))
print(dict(hs)); print(tr[:16]); print('CF7F y E6D1',dict(cnt)); [print(x) for x in bad]
