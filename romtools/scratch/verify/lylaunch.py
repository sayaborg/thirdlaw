# レイノス 3 面・4a の始め：自機と味方 2 機が艦から順に出る動き（$A132・$A198 → 処理 $2154・$21E2）を測る（検証 335 章）
# 使い方：python3 romtools/scratch/verify/lylaunch.py 状態
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,s32,D
st=sys.argv[1]; e=emu(); e.load(open(D+st+'.bin','rb').read()); pv={}; m=mem(e); last=-1
for f in range(5000):
    stop=w16(m,0x8076)==last; last=w16(m,0x8076)
    e.step([['A'],['B'],['C'],['START']][f//16%4] if stop and f%16<8 else []); m=mem(e); t=w16(m,0x8076)
    for i in range(3):
        a=0xB030+44*i; h=w16(m,a); x=s16(w16(m,a+12)); k=(h,x!=pv.get((i,'x'),x))
        if k!=pv.get(i) or (i==0 and t%64==0 and t!=pv.get('t')): print('経過',t,'枠',i,'処理 %04X'%h,'画面',x,s16(w16(m,a+8)),'速さ',round(s32(m,a+0x1E),2),round(s32(m,a+0x22),2),'カメラ',w16(m,0xF098),w16(m,0xF09C),'残り',w16(m,a+0x28))
        pv[i]=k; pv[i,'x']=x
    pv['t']=t
    if t>520: break
print('止まった f',f,'8000/8002 %04X %04X'%(w16(m,0x8000),w16(m,0x8002)))
