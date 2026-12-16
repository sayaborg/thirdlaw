# ヴァルケン：機体の歩く速さを実機で。自機は止めたまま（耐久は戻す）、カメラが動かないフレームだけ、出た時の耐久で選んだ物の横の位置の差を数える
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
st=sys.argv[1]; N=int(sys.argv[2]); HPS={int(v) for v in sys.argv[3].split(',')}
e=Emu('v'); e.load(open(S+st,'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
live={}; C=collections.defaultdict(collections.Counter); pc=None
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
    cam=(rd(r,0x19CC),rd(r,0x19CE)); seen=set()
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) not in (0x8283,0x8483) or s==0x14CA or rd(r,s)==0: continue
        seen.add(s); x=s16(rd(r,s+0x22))+r[s+0x21]/256
        if s not in live: live[s]=[s16(rd(r,s+0x0A)),x]; continue
        hp0,px=live[s]
        if hp0 in HPS and cam==pc: C[hp0][round(abs(x-px),4)]+=1
        live[s][1]=x
    for s in list(live):
        if s not in seen: live.pop(s)
    pc=cam
for h,c in C.items(): print(st,'出た耐久',h,'横の差（多い順）',[(v,n) for v,n in c.most_common(6) if v>0],'大きい順(5回以上)',sorted([v for v,n in c.items() if n>=5],reverse=True)[:4])
