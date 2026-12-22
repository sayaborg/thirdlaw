# レイノス 5 面目の終わり：強い機体（$4FCE）が出てから成功の旗（$B750）までを、倒す・倒さないで測る（検証 330 章）
# 使い方：python3 romtools/scratch/verify/ly5end.py 倒す f（強い機体が出てから。-1 なら倒さない）
#  合流の味方（$4298）を自機の所へ運んで触れさせ、合流したら面の経過フレーム $8076 を 7150 に進めて待ち時間を縮める。自機の耐久は 16 に保つ
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,D
kill=int(sys.argv[1]); e=emu(); e.load(open(D+'st_stage5_play.bin','rb').read()); e.step([])
def put(a,v,n=2):
    for i in range(n): e.data.memory.assign(0xFF0000+a+i,'|u1',(v>>(8*(n-1-i)))&255)
met=ace=None; last=None; talk=[]
for f in range(16000):
    e.step(talk); m=mem(e); talk=[['A'],['B'],['C'],['START']][f//8%4] if w16(m,0x8000)==1 and 0x5000<=w16(m,0x8002)<0x7000 and f%8<4 else []; put(0xB044,16,1)
    if met is None:
        for a in range(0xB05C,0xB558,0x2C):
            if w16(m,a)==0x4298:
                for k in (8,12): put(a+k,w16(m,0xB030+k))
            if w16(m,a)==0x4332: met=f; print('合流 f',f,'時計',w16(m,0x8076),w16(m,0x8078)); break
        continue
    if f%600==0: print('  f',f,'時計',w16(m,0x8076),'仕事 %X%04X'%(w16(m,0x8000),w16(m,0x8002)),'自機 %X 耐久 %d'%(w16(m,0xB030),m[0xB044]))
    if w16(m,0x8076)==40: print('時計',w16(m,0x8076),w16(m,0x8078)); put(0x8076,7150)
    for a in range(0xB05C,0xB558,0x2C):
        h=w16(m,a)
        if h in (0x4FCE,0x5084,0x5090) and w16(m,a+0x18) is not None:
            if ace is None: ace=(a,f); print('強い機体 f',f,'枠 %X 処理 %X 耐久 %d 時計 %d'%(a,h,m[a+0x14],w16(m,0x8076)))
    if ace:
        a=ace[0]; h=w16(m,a)
        if h!=last: print('出てから',f-ace[1],'処理 %X 操縦 %d 耐久 %d 数え %d 画面 (%d,%d)'%(h,m[a+0x15],m[a+0x14],w16(m,a+0x28),s16(w16(m,a+0xC)),s16(w16(m,a+8)))); last=h
        if kill>=0 and f-ace[1]==kill: put(a+0x14,255,1); print('倒す')
        if w16(m,0xB750): print('成功の旗：出てから',f-ace[1],'時計',w16(m,0x8076)); break
