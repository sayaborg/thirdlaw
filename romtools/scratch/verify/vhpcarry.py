# ヴァルケン：場面が替わる時、自機の耐久が残るか（検証 363 章）。使い方：python3 romtools/scratch/verify/vhpcarry.py 状態 [耐久 50] [フレーム 1500] [end]
#   end を付けると、場面の終わりの待ち $01FE に 2 を入れて次の場面へ進める（$80:9C63 と同じ）。武器の残り P（$005C〜）も書き出す。
#   場面 $19D0・自機の耐久 $14D4・自機の処理 $14CA の変わり目を書き出す。会話は A で送る。
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
st=sys.argv[1]; H=int(sys.argv[2]) if len(sys.argv)>2 else 50; N=int(sys.argv[3]) if len(sys.argv)>3 else 1500
e=Emu('v'); e.load(open('assets/original/romdata/states/'+st+'.bin','rb').read())
W=lambda a:struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]
def put(a,v):
    for i in(0,1): e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255)
last=None; pc=-1; stuck=0; s0=W(0x19D0); print(st,'場面',s0,'耐久',W(0x14D4))
for f in range(N):
    c=W(0x19C2); stuck=stuck+1 if c==pc else 0; pc=c
    if W(0x19D0)==s0:
        put(0x14D4,H)
        if len(sys.argv)>4: put(0x5C,7)
    if len(sys.argv)>4 and f==10: put(0x1FE,2)
    e.step(['A'] if stuck%20>10 else (['RIGHT'] if W(0x19D0)==s0 else []))
    now=(W(0x19D0),W(0x14D4))
    if now!=last: print('f',f,'場面 %d 耐久 %d'%now,'弾倉',[W(0x5C+2*i) for i in range(5)])
    last=now
