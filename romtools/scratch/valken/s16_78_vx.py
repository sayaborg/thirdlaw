"""場面 16 の種類 78：横の速さの寄せ方と頭打ちを毎フレーム見る。python3 v78.py st_sc16_play.bin 600
（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
prev={}; N=int(sys.argv[2]); hist={}
for f in range(N):
    W(0x14D4,256); e.step([]); r=R()
    for b in range(0x1578,0x17BC,0x3A):
        if rd(r,b)!=0xF924: continue
        vx=s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536; vy=s16(rd(r,b+0x1E))+rd(r,b+0x1C)/65536
        inp=rd(r,0x19E4)
        hist.setdefault(b,[]).append((f,vx,vy,s16(rd(r,b+0x22)),s16(rd(r,b+0x26))))
for b,h in hist.items():
    print('物',hex(b),len(h),'フレーム')
    dv=[round(h[i][1]-h[i-1][1],5) for i in range(1,len(h))]
    from collections import Counter
    print(' 横の速さの変化（多い順）',Counter(dv).most_common(6))
    print(' 横の速さ 最大 %.4f 最小 %.4f'%(max(x[1] for x in h),min(x[1] for x in h)))
    dvy=[round(h[i][2]-h[i-1][2],5) for i in range(1,len(h))]
    print(' 縦の速さの変化（多い順）',Counter(dvy).most_common(6))
    print(' 縦の速さ 最大 %.4f 最小 %.4f'%(max(x[2] for x in h),min(x[2] for x in h)))
    for x in h[::40]: print('  ',x[0],'%.3f %.3f'%(x[1],x[2]),x[3],x[4])
