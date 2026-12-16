# ヴァルケン：前の解析の道の求め方（s3path：当たりの格子の BFS）で、自機を 4 px/f ずつ道に沿って運ぶ（準備）。
# 物は原作の配置表の処理で自然に出る。着いたら状態を書き出す。 使い方：SCENE=n python3 vcarry.py 元 先 x,y [x,y …]
import sys,os,struct,math; sys.path.insert(0,'/home/user/thirdlaw/romtools'); os.chdir('/home/user/thirdlaw/assets/original/romdata')
import s3path
from emu import Emu
e=Emu('v'); e.load(open('states/'+sys.argv[1],'rb').read())
rd=lambda a: struct.unpack_from('<H',e.ram()[0x7e0000],a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def w16(a,v): v&=0xffff; e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8)
def ppos(): return rd(0x1bc)+s16(rd(0x14ec)), rd(0x1be)+s16(rd(0x14f0))
WATCH={int(h,16) for h in os.environ.get('WATCH','').split(',') if h}; SEEN={}
for g in [tuple(int(v) for v in a.split(',')) for a in sys.argv[3:]]:
    P=s3path.path(s3path.bfs(ppos()),g); x,y=ppos(); i=0; f=0
    while i<len(P) and f<6000:
        tx,ty=P[i]; d=math.hypot(tx-x,ty-y)
        if d<=4: x,y=tx,ty; i+=1
        else: x+=4*(tx-x)/d; y+=4*(ty-y)/d
        if os.environ.get('CAM'):
            cx,cy=max(0,int(x)-128),max(0,int(y)-136)
            for a,v in ((0x1bc,cx),(0x19cc,cx),(0x1be,cy),(0x19ce,cy)): w16(a,v)
        w16(0x14ec,int(x)-rd(0x1bc)); w16(0x14f0,int(y)-rd(0x1be))
        for a in (0x14ca+0x18,0x14ca+0x1a,0x14ca+0x1c,0x14ca+0x1e): w16(a,0)
        w16(0x14d4,256); e.step([]); f+=1
        r=e.ram()[0x7e0000]
        for a in range(0x600,0x1A00,2):
            if struct.unpack_from('<H',r,a+2)[0] in (0x8283,0x8483) and (struct.unpack_from('<H',r,a)[0] in WATCH or (not WATCH and a<0x1008)): SEEN.setdefault(struct.unpack_from('<H',r,a)[0],(f,ppos(),struct.unpack_from('<H',r,a+0x0A)[0]))
    print(g,'着いた',ppos(),'cam',rd(0x19CC),rd(0x19CE),rd(0x1bc),rd(0x1be),'f',f,'場面',e.ram()[0x7e0000][0x19d0])
print('見えた処理（f, 自機の位置, 耐久）',{'%04X'%k:v for k,v in SEEN.items()})
open('states/'+sys.argv[2],'wb').write(e.save())
