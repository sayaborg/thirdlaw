# ステージ3 の 3 段目の通路：くぼみから次の所まで、実機の自機は何 f で着くか（設計の見直し 116）
#  python3 v3lane_time.py。状態 st_s3_corr。通路のミサイル 0x50 は、待ち（$82:C879）の枠を毎 f 書きもどして止めておく。横・縦は地図の px（縦は自機の中心）
import sys, struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); blob=open('assets/original/romdata/states/st_s3_corr.bin','rb').read(); A=0x7E0000
W=lambda m,a:struct.unpack_from('<H',m,a)[0]; S=lambda m,a:struct.unpack_from('<h',m,a)[0]
hold=[None]
def step(keys):
    if hold[0]:
        o,b=hold[0]
        for i in range(0,0x3A,2): e.data.memory.assign(A+o+i,'<u2',struct.unpack_from('<H',b,i)[0])
    e.data.memory.assign(A+0x14D4,'<u2',0x100); e.step(keys); m=bytes(e.ram()[A])
    if not hold[0]:
        for o in range(0x1578,0x17BC,0x3A):
            if W(m,o)==0xC879: hold[0]=(o,m[o:o+0x3A])
    return S(m,0x1BC)+S(m,0x14EC), S(m,0x1BE)+S(m,0x14F0), m
def settle(tx,n=600,hop=1):   # 横 tx へ歩いて止まる
    p=step([])
    for f in range(n):
        d=tx-p[0]; k=[]
        if abs(d)>3: k=['RIGHT' if d>0 else 'LEFT']
        if abs(d)>40 and f%90<4: k.append('A')
        if hop and f%50<30 and abs(d)>3 and f%200>100: k.append('B')
        p=step(k)
        if abs(d)<=3 and f>30:
            for _ in range(40): p=step([])
            if abs(tx-p[0])<=6: return p
    return p
def run(jump,tx,ty,verb=0,n=400):   # 右へ。jump：始めに跳ぶボタンを押し続ける f。床に着いたらダッシュ
    for f in range(n):
        k=['RIGHT']
        if f<jump: k.append('B')
        elif (f-jump)%6<3: k.append('A')
        x,y,m=step(k)
        if verb and f%10==0: print(f,x,y)
        if x>=tx and y>=ty: return f
    return None
if __name__=='__main__':
    e.load(blob); m=bytes(e.ram()[A]); print('始め',S(m,0x1BC)+S(m,0x14EC),S(m,0x1BE)+S(m,0x14F0))
    for f in range(1500):
        p=step([])
        if hold[0]: break
    print('止めた f',f,p[:2],hold[0] and hex(hold[0][0]))
    def leg(name,tx,ty,jumps):
        sv=e.save(); print(name,'始め',step([])[:2]); best=(999,None)
        for j in jumps:
            e.load(sv); r=run(j,tx,ty); print('  跳ぶ',j,'f：着いた f',r)
            if r and r<best[0]: best=(r,e.save())
        if best[1]: e.load(best[1])
    settle(60); leg('左の端 → 2 つ目のくぼみ',560,1290,(0,10,20,30))
    for x0 in (660,640,600):
        p=settle(x0,hop=0); sv=e.save(); leg('2 つ目のくぼみ → 縦穴（横 %d から）'%x0,1010,1310,(0,10,20,30,40,50,60,70,80,100)); e.load(sv)
