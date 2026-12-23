# レイノス2 任務 7：QZ を自機のまわりの決まった所に留めて撃ち、どの物の耐久が減るかを見る（検証 535 章）。物 99＝体（箱 6 つ）、100＝芯の箱（±16）、101〜112＝部品
# 使い方：python3 -W ignore l2qzwhere.py [状態 l2_run_m7_4500] [武器 13、0 は状態のまま] [f 160]　画面は /tmp/qz*.png にだけ書く
import sys,collections; sys.path[:0]=['romtools']
A=sys.argv[1:]; sys.argv=sys.argv[:1]
import leynos2_weapon_fire as F
st=A[0] if A else 'l2_run_m7_4500'; wp=int(A[1]) if len(A)>1 else 13; N=int(A[2]) if len(A)>2 else 160; KILL='-k' in A   # -k：部品 101〜112 を先に全部倒しておく
A=[a for a in A if a!='-k']
e=F.e; OT=F.OT; B=lambda k:OT+120*k; S=F.s16; L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
def W(a,v): v&=65535; e.poke8(a,v>>8); e.poke8(a+1,v&255)
print('武器',F.N.get(str(wp)))
POS=((170,-60),(170,-45),(170,-30),(170,-15),(170,0),(-170,-60),(-170,-45),(-170,-30),(-170,-15),(-170,0),(-46,-150),(-30,150)) if KILL else ((170,-29),(170,-10),(170,20),(-190,-29),(-190,-10),(-190,20),(-46,-170),(-46,120))
for dx,dy in POS:   # 体（物 99）の、自機からの位置 px（右・下が正）
    F.load(st+'.st'); e.run(1)
    if KILL:
        for k in range(101,113): W(B(k)+0x1C,0)
        for _ in range(40): W(0x060189A8,700); W(B(100)+0x1C,10000); e.step([])
    wp and F.setslot(2,wp); hp={}; D=collections.Counter(); ar=set(); a0=F.slot(2)[4]; ammo=0; end=collections.Counter(); prev={}
    for f in range(N):
        W(0x060189A8,700); px,py=S(e.peek16(B(3)+0x20)),S(e.peek16(B(3)+0x22)); X,Y=px+dx*16,py+dy*16
        W(B(99)+0x20,X); W(B(99)+0x22,Y); W(B(99)+0x10,0); W(B(99)+0x12,0); ar.add((e.peek16(B(99)+0x1E),e.peek16(B(100)+0x1E)))
        for k in range(99,113):
            h=S(e.peek16(B(k)+0x1C))
            if k in hp and h<hp[k]: D[k]+=hp[k]-h
            hp[k]=h
            if h<900 and k<113 and L(B(k)+4)>>16==0x60A: W(B(k)+0x1C,1000 if k>100 else 10000); hp[k]=1000 if k>100 else 10000
        a=F.slot(2)[4]; ammo+=max(0,a0-a); a0=a
        e.step((['B'] if f%8<6 else [])+(['RIGHT' if dx>0 else 'LEFT'] if f<4 else ['UP'] if abs(dx)<60 and dy<0 else ['DOWN'] if abs(dx)<60 else []))
        now={k:(S(e.peek16(B(k)+0x20)),S(e.peek16(B(k)+0x22)),L(B(k)+4)) for k in range(33,81) if L(B(k)+4)}
        for k,q in prev.items():
            if (k not in now or now[k][2]!=q[2]) and abs(q[0]-X)<200*16 and abs(q[1]-Y)<200*16: end[(round((q[0]-X)/128)*8,round((q[1]-Y)/128)*8)]+=1
        prev=now
    e.img().save('/tmp/qz%d_%d.png'%(dx,dy))
    print('体の位置',(dx,dy),'装甲（体, 芯）',sorted(ar),'撃った弾',ammo,'減った耐久',dict(sorted(D.items())),'100 の位置',tuple(round((S(e.peek16(B(100)+o))-S(e.peek16(B(99)+o)))/16) for o in (0x20,0x22)),'弾の終わる所（体から）',end.most_common(6),flush=True)
