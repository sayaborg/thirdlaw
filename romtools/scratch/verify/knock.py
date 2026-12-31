# 平らな床に立つヴァルケンの自機の速さを書きかえ、止まるまでの道のりを測る（床では縦の速さが次のフレームで 0 に戻る）。python3 romtools/scratch/verify/knock.py 状態の名前
# 出すのは、0・1・2・4・8・12・16・24・32・48・64・99 フレーム後の [横, 縦, 横の速さ, 縦の速さ]（px、px/f）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
import math
e=Emu('v'); B=open('assets/original/romdata/states/%s.bin'%sys.argv[1],'rb').read()
W=lambda a,v:[e.data.memory.assign(0x7E0000+a+i,'|u1',(v>>8*i)&255) for i in (0,1)]
for v,deg in ((1.5,0),(1.5,45),(3,0),(3,45),(3.5,30),(4,0)):
    e.load(B); [ (W(0x14D4,256),e.step()) for _ in range(30)]
    vx=-v*math.cos(math.radians(deg)); vy=-v*math.sin(math.radians(deg))
    for a,q in ((0x14E2,vx),(0x14E6,vy)): i=int(round(q*65536))&0xffffffff; W(a,i&0xffff); W(a+2,i>>16)
    X=[];x0=None
    for f in range(100):
        m=bytes(e.ram()[0x7E0000]); h=lambda a:struct.unpack_from('<h',m,a)[0]; g=lambda a:struct.unpack_from('<i',m,a)[0]/65536
        x=h(0x14EC)+h(0x19CC); y=h(0x14F0)+h(0x19CE); x0=x0 or (x,y); X.append((x-x0[0],y-x0[1],round(g(0x14E2),2),round(g(0x14E6),2))); W(0x14D4,256); e.step()
    print(v,deg,[X[i] for i in (0,1,2,4,8,12,16,24,32,48,64,99)])
