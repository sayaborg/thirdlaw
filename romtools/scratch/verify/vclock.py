# ヴァルケンの場面の時計 $19C2 を毎フレーム記録し、増え方と 0 に戻る所を見る（検証 86）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v')
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); n=int(sys.argv[1])
    rd=lambda: struct.unpack_from('<H',e.ram()[0x7e0000],0x19C2)[0]
    c0=rd(); prev=c0; stops=0; runs=[]; r0=None; resets=[]; steps=[]
    for f in range(n):
        e.step(['B'] if f%20==0 else []); c=rd()
        if c==prev:
            stops+=1; r0=f if r0 is None else r0
        else:
            if r0 is not None: runs.append((r0,f-r0)); r0=None
            if c<prev: resets.append((f,prev,c))
            elif c-prev!=1: steps.append((f,c-prev))
        prev=c
    print(st,'start',c0,'end',prev,'frames',n,'still',stops,'resets',resets[:5],'jumps',steps[:5],'still_runs',runs[:8])
