# レイノス2：宇宙の大きい敵 R15（$060A31A8）を自機の横 90 px に留め、向きと側を変えて撃ち、前の箱（本体。装甲 40）と体の箱（次の枠 $060A362C。装甲 9）のどちらに当たるかを見る（検証 534 章）
# 使い方：python3 -W ignore l2r15front.py [状態 l2_run_m5_1500] [物 92] [武器の番号 13、0 は状態のまま] [f 200] 　画面は /tmp/r15f*.png にだけ書く
import sys,collections; sys.path[:0]=['romtools']
A=sys.argv[1:]; sys.argv=sys.argv[:1]
import leynos2_weapon_fire as F
st=A[0] if A else 'l2_run_m5_1500'; n=int(A[1]) if len(A)>1 else 92; wp=int(A[2]) if len(A)>2 else 13; N=int(A[3]) if len(A)>3 else 200
e=F.e; OT=F.OT; B=lambda k:OT+120*k; S=F.s16; L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
def W(a,v): v&=65535; e.poke8(a,v>>8); e.poke8(a+1,v&255)
print('武器',F.N.get(str(wp)))
for side in (1,-1):
    for face in (0,1):
        F.load(st+'.st'); e.run(1); wp and F.setslot(2,wp); prev={}; end=collections.Counter(); hp=0; fc=collections.Counter(); a0=F.slot(2)[4]; keep=[n,n+1]
        for f in range(N):
            W(0x060189A8,700); px,py=S(e.peek16(B(3)+0x20)),S(e.peek16(B(3)+0x22))
            for k in range(81,113):   # ほかの敵は遠くへ
                if k not in keep and L(B(k)+4): W(B(k)+0x22,py-0x2000)
            if L(B(n)+4)!=0x060A31A8: print('本体が替わった',f); break
            hp+=1000-S(e.peek16(B(n)+0x1C)); W(B(n)+0x1C,1000)
            for k in keep: W(B(k)+0x20,px+side*90*16); W(B(k)+0x22,py-12*16); W(B(k)+0x10,0); W(B(k)+0x12,0); e.poke8(B(k)+14,(e.peek8(B(k)+14)&0xFE)|face)
            e.step((['B'] if f%8<6 else [])+(['RIGHT' if side>0 else 'LEFT'] if f<4 else []))
            fc[e.peek8(B(n)+14)]+=1
            now={k:(S(e.peek16(B(k)+0x20)),S(e.peek16(B(k)+0x22)),L(B(k)+4)) for k in range(20,81) if L(B(k)+4)}
            for k,q in prev.items():
                if (k not in now or now[k][2]!=q[2]) and abs(q[0]-(px+side*1440))<80*16: end[round((q[0]-px-side*1440)/16)]+=1
            prev=now
            if f==N-1: e.img().save('/tmp/r15f%d%d.png'%(side>0,face))
        print('敵は自機の','右' if side>0 else '左','向きの印',face,dict(fc),'撃った弾',a0-F.slot(2)[4],'本体の傷',hp,'弾の終わる所',sorted(end.items())[:16],flush=True)
