# SCENE=n python3 go.py 状態 x y [あとで見るフレーム] [保存名]：道に沿って自機を運び、そのあと様子を見る
import os,sys
from sv import *
import s3path
def go(goal,step=3):
    r=R(); x,y=P(r); D=s3path.bfs((x,y)); Pth=s3path.path(D,goal)
    for tx,ty in Pth:
        for _ in range(40):
            d=math.hypot(tx-x,ty-y)
            if d<=step: x,y=tx,ty; break
            x+=step*(tx-x)/d; y+=step*(ty-y)/d; c0=rd16(R(),0x19c2); place(int(x),int(y),1); n=0
            while rd16(R(),0x19c2)==c0 and n<2500:   # 会話で止まったら B で送る
                n+=1; w16(0x14d4,256); e.step(['B'] if (n>150 and n%8<4) else [])
            if n>100: print('   会話（時計 %d、自機 %s）'%(c0,P(R())))
    r=R(); print('着いた',P(r),'時計',rd16(r,0x19c2),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19cc,2)],[desc(r,s) for s in slots(r)])
if __name__=='__main__':
    e.load(open(sys.argv[1],'rb').read()); ims=[]
    go((int(sys.argv[2]),int(sys.argv[3])))
    name=sys.argv[5] if len(sys.argv)>5 else 'go'
    open('st_%s.bin'%name,'wb').write(e.save())
    survey(int(sys.argv[4]) if len(sys.argv)>4 else 600,'着いたあと',ims,name,every=300,stopsc=False)
    sheet(ims,'/tmp/%s.png'%name,cols=10,scale=0.5)
