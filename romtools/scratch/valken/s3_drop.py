"""ステージ3 の天井から落ちる物（種類 44）：かけら（処理 $82:BF04）の出る所と速さのばらつき。python3 s3_drop.py st_s3_k44.bin 600
自機を落ちる物の真下へ運び、出たかけらの最初の位置（落ちる物からの差）と速さを集める。（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
seen=set(); dx=[];dy=[];vx=[];vy=[]; life=None; L=[]
for f in range(int(sys.argv[2])):
    W(0x14D4,256); e.step([]); r=R()
    par=[b for b in range(0x1286,0x1A00,0x3A) if rd(r,b) in (0xBEB8,0xBECE,0xBEEF)]
    for b in range(0x088E,0x1A00,0x3A):
        if rd(r,b)==0xBF04 and rd(r,b+2)==0x8283:
            k=(b,rd(r,b+0x12))
            if rd(r,b+0x12)<=1 and (b,f//2) not in seen:
                seen.add((b,f//2))
                if not par: continue
                p=min(par,key=lambda q: abs(s16(rd(r,q+0x22))-s16(rd(r,b+0x22))))
                v1=s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536; v2=s16(rd(r,b+0x1E))+rd(r,b+0x1C)/65536
                n=rd(r,b+0x12)
                dx.append(s16(rd(r,b+0x22))-s16(rd(r,p+0x22))-round(v1*n)); dy.append(s16(rd(r,b+0x26))-s16(rd(r,p+0x26))-round(v2*n)); vx.append(v1); vy.append(v2)
    if len(sys.argv)>3 and life is None and dx: life=[b for b in range(0x088E,0x1A00,0x3A) if rd(r,b)==0xBF04][-1]
    if life is not None and len(L)<40: L.append((f,'%04X'%rd(r,life),s16(rd(r,life+0x22)),s16(rd(r,life+0x26)),round(s16(rd(r,life+0x1A))+rd(r,life+0x18)/65536,3),round(s16(rd(r,life+0x1E))+rd(r,life+0x1C)/65536,3),rd(r,life+0x12)))
    if f==5 and par: print('落ちる物',[(hex(q),'%04X'%rd(r,q),s16(rd(r,q+0x22)),s16(rd(r,q+0x26))) for q in par],'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)))
    if par and f<10: W(0x14EC,rd(r,par[0]+0x22))
print('かけら',len(vx))
for x in L: print('  一生',x)
if vx: print('横の差',min(dx),max(dx),'縦の差',min(dy),max(dy),'横の速さ %.3f〜%.3f 縦の速さ %.3f〜%.3f'%(min(vx),max(vx),min(vy),max(vy)))
# 1 つのかけらの一生（引数 4 に 'life' を付けたとき）
