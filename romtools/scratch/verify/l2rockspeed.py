# レイノス2：任務 2 の落石が左へ進む平均の速さを実機で見る（検証 376 章）。リポジトリの根で動かす：python3 romtools/scratch/verify/l2rockspeed.py
import sys; sys.path[:0]=['romtools']
sys.argv=['x','l2_run_m2_1500','1']
exec(open('romtools/scratch/verify/l2rockbounce.py').read().split("H=[384")[0])
tr={}
for f in range(600):
    pk(0x060189A8,3000); e.run(1); cx,cy=P32(0x060189FC),P32(0x06018A00)
    for k in range(20,250):
        o=T+120*k
        if P32(o)==0x060A9838 and P32(o+4)==0x060A9668:
            tr.setdefault(k,[]).append((f,((S(e.peek16(o+0x20))+cx)&0xffffffff)>>4,((S(e.peek16(o+0x22))+cy)&0xffffffff)>>4,-S(e.peek16(o+0x10))/16,e.peek16(o-20)&7))
for k,t in tr.items():
    print('実',k,'大きさ',t[0][4],'f',t[0][0],t[-1][0],'x',t[0][1],t[-1][1],'y',t[0][2],t[-1][2],'平均',round((t[0][1]-t[-1][1])/max(1,t[-1][0]-t[0][0]),2),'最大の横',max(q[3] for q in t),'60fごとx',[q[1] for q in t[::60]])
