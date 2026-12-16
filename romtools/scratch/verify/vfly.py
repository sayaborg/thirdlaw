# ヴァルケン ステージ2 の強制の画面送りの区間を、先読みで上下を選んで進む（自然に進める準備）。耐久は戻す。
# 10 f ごとに 上・下・そのまま（いつも右）を 60 f 先まで試し、自機の x が大きく残る手を選ぶ。カメラが目標を越えたら状態を書き出す。
import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
src,dst,goal=sys.argv[1],sys.argv[2],int(sys.argv[3])
e=Emu('v'); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
e.load(open(S+src,'rb').read())
def hp(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
C=[['RIGHT','UP','B'],['RIGHT','DOWN'],['RIGHT'],['RIGHT','UP']]
f=0
while True:
    r=e.ram()[0x7e0000]; cam=rd(r,0x19CC)
    if cam>=goal or f>20000: break
    base=e.save(); best=None
    for c in C:
        e.load(base)
        for i in range(60): hp(); e.step(c if i<10 else c)
        r=e.ram()[0x7e0000]; sc=s16(rd(r,0x14CA+0x22)) if rd(r,0x14CA) else -999
        if best is None or sc>best[0]: best=(sc,c)
    e.load(base)
    for i in range(10): hp(); e.step(best[1])
    f+=10
    if f%500==0: r=e.ram()[0x7e0000]; print(f,'cam',rd(r,0x19CC),'me',s16(rd(r,0x14CA+0x22)),rd(r,0x14CA+0x26),best,flush=True)
r=e.ram()[0x7e0000]; print('end',f,'cam',rd(r,0x19CC),'scene',r[0x19d0])
open(S+dst,'wb').write(e.save())
