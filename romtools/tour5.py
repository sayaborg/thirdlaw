# 場面をまわる：SCENE=n python3 tour4.py 状態 [待ちフレーム]
import os,sys,json
from u4 import *
import s3path
sc=int(os.environ['SCENE']); e.load(open(sys.argv[1],'rb').read()); pre=int(sys.argv[2]) if len(sys.argv)>2 else 0
KN={}
for kk,v in json.load(open('scenes/kinds.json')).items():
    for t in v['templates']: KN.setdefault(t['handler'],int(kk))
ST={}; seen={}; ims=[]; F=[0]; lastsc=[R()[0x19d0]]
def tick(k=[]):
    w16(0x14d4,256); e.step(k); F[0]+=1; r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be))
    c=rd16(r,0x19c2)
    while c==ST.get('c') and ST.get('n',0)<3000:   # 会話で止まっている間は進めない（B で送る）
        ST['n']=ST.get('n',0)+1
        if ST['n']==150: ims.append(e.img().convert('RGB')); print('  f%5d 時計 %d で会話'%(F[0],c))
        w16(0x14d4,256); e.step(['B'] if (ST['n']>200 and ST['n']%8<4) else []); r=R(); c=rd16(r,0x19c2)
    ST['c']=c; ST['n']=0; cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be))
    for sl in slots(r):
        h=rd16(r,sl)
        if h not in seen:
            seen[h]=1; print('  f%5d 新しい敵 %s kind %s 画面(%d,%d) cam(%d,%d) +08=%04X'%(F[0],desc(r,sl),('%02X'%KN[h]) if h in KN else '?',s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26)),cx,cy,rd16(r,sl+8)))
    if r[0x19d0]!=lastsc[0]: print('  f%5d 場面 %d → %d'%(F[0],lastsc[0],r[0x19d0])); lastsc[0]=r[0x19d0]
    if F[0]%120==0: ims.append(e.img().convert('RGB'))
    return r
for _ in range(pre): tick()
r=R(); p0=P(r); print('始点',p0,'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19cc,2)],'grav %04X'%rd16(r,0x1958))
O=json.load(open('scenes/objects.json'))[str(sc)]
D=s3path.bfs(p0); print('届く格子',len(D))
OFF=int(os.environ.get('OFF','0')); XMIN=int(os.environ.get('XMIN','-9999')); T=sorted(set((o[1]-OFF,o[2]) for o in O if o[1]-OFF>XMIN and o[1]-OFF<int(os.environ.get('XMAX','99999')) and not (os.environ.get('SKIP') and abs(o[1]-OFF-int(os.environ['SKIP']))<260)))
x,y=p0
for g in T:
    Pth=s3path.path(D,g)
    # 近い所から続ける
    i=min(range(len(Pth)),key=lambda j:(Pth[j][0]-x)**2+(Pth[j][1]-y)**2)
    Pth=s3path.path(s3path.bfs((int(x),int(y))),g)
    while len(Pth)>1 and math.hypot(Pth[-1][0]-g[0],Pth[-1][1]-g[1])<56: Pth.pop()
    for tx,ty in Pth:
        for _ in range(40):
            d=math.hypot(tx-x,ty-y)
            if d<=4: x,y=tx,ty; break
            x+=4*(tx-x)/d; y+=4*(ty-y)/d
            r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(int(x)-cx)&0xffff); w16(0x14f0,(int(y)-cy)&0xffff); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); tick()
        if R()[0x19d0]!=sc: break
    for _ in range(45):
        r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(int(x)-cx)&0xffff); w16(0x14f0,(int(y)-cy)&0xffff); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); tick()
    if R()[0x19d0]!=sc: print('場面が変わった。目標',g); break
    if rd16(R(),0x14ca)==0: print('自機が消えた。目標',g,'位置',(int(x),int(y)),'f',F[0]); break
    print('   着いた',g,'f',F[0],'cam',rd16(R(),0x1bc),s16(rd16(R(),0x1be)),'いる敵',' '.join(desc(R(),s) for s in slots(R()))[:150])
r=R(); print('終わり',P(r),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'f',F[0],'時計',rd16(r,0x19c2),'場面',r[0x19d0])
sheet(ims[:96],'/tmp/tour%02d.png'%sc,cols=12,scale=0.5); open('st_sc%02d_tour_end.bin'%sc,'wb').write(e.save())
