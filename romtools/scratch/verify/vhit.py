# ヴァルケン：組（＋2A）で選んだ物の耐久を書きかえて「撃たれた」ことにし、そのあとの動き（地図の横・縦）と仮のパッドの結果を見る。
# 使い方：python3 vhit.py 状態 組(16進) 待つf 下げる量 見るf   例：python3 vhit.py st_sc07_play.bin A093 200 60 120
import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
st,SET,W0,D,N=sys.argv[1],int(sys.argv[2],16),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
e=Emu('v'); e.load(open(S+st,'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def hpw(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
def objs(r): return [s for s in range(0x600,0x1A00,2) if rd(r,s+2) in (0x8283,0x8483) and s!=0x14CA and rd(r,s) and rd(r,s+0x2A)==SET]
for f in range(W0):
    hpw(); e.step([]); r=e.ram()[0x7e0000]
    if objs(r): break
r=e.ram()[0x7e0000]; T=objs(r); print(st,'組 %04X'%SET,'見つけた f',f,'物',[hex(s) for s in T])
if not T: sys.exit()
s=T[0]; h=s16(rd(r,s+0x0A)); e.data.memory.assign(0x7E0000+s+0x0A,'<u2',h-D); print('耐久',h,'→',h-D,'＋36',s16(rd(r,s+0x36)))
pv=None; out=[]
for f in range(N):
    hpw(); e.step([]); r=e.ram()[0x7e0000]
    if rd(r,s+0x2A)!=SET: out.append('消えた'); break
    X=rd(r,0x19CC)+s16(rd(r,s+0x22))+r[s+0x21]/256; Y=rd(r,0x19CE)+s16(rd(r,s+0x26))+r[s+0x25]/256; P=rd(r,0x19CC)+s16(rd(r,0x14CA+0x22))
    if pv: out.append('%d:%+.2f/%+.2f(+36=%d,自機%s,向き%s)'%(f,X-pv[0],Y-pv[1],s16(rd(r,s+0x36)),'左' if P<X else '右','左' if rd(r,s+0x0E)&0x4000 else '右'))
    pv=(X,Y)
print(' '.join(out))
