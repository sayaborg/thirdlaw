"""ガンハザード：ダッシュで敵にぶつかった時の、自機と敵の速さ・傷を測る：ghslam.py 1-2 1200 DF7A 5（面・画面の左端・敵の定義・集める回数）"""
import sys; sys.path[:0]=[__file__.rsplit('/', 3)[0]]
import gunhazard as H
g=H.Game(); st,want,foe,N=sys.argv[1],int(sys.argv[2]),int(sys.argv[3],16),int(sys.argv[4]); g.start(1,st); e=g.e
u=lambda w,a:int(w[a])|int(w[a+1])<<8
s16=lambda v:v-65536 if v>32767 else v
V=lambda w,a:(s16(u(w,a+0xE))*65536+u(w,a+0xC))/65536
Y=lambda w,a:(s16(u(w,a+0x12))*65536+u(w,a+0x10))/65536
f=n=0; k=0; C={}; prev=None; watch=0; mx=0
while n<N and f<9000:
    w=e.ram()[0x7E0000]; P=0xE00; x=s16(u(w,P+0x16)); L=[a for a in range(0xF40,0x1340,0x40) if u(w,a) and u(w,a+0x30)==foe and u(w,a+0x28)]
    if u(w,0x89)<want: btn=['RIGHT','Y'] if f%40<34 else ['RIGHT','B']
    elif not L: btn=[]
    else:
        a=min(L,key=lambda a:abs(s16(u(w,a+0x16))-x)); d='RIGHT' if s16(u(w,a+0x16))>x else 'LEFT'
        if k==0: way=d
        btn=[way] if k in (0,1,2) or 6<=k<60 else []; k=(k+1)%80
    e.step(btn); f+=1; q=e.ram()[0x7E0000]; mx=max(mx,abs(V(q,P)))
    gap=min([abs(s16(u(q,a+0x16))-s16(u(q,P+0x16))) for a in L] or [999]); t=(hex(u(q,P)),hex(u(q,P+0x34))); c=C.setdefault(t,[0,999,0]); c[0]+=1; c[1]=min(c[1],gap); c[2]=max(c[2],abs(V(q,P)))
    hp,hq=u(w,P+0x24),u(q,P+0x24)
    if u(w,0x89)>=want and hq<hp:
        near=[(hex(a),s16(u(q,a+0x16))-s16(u(q,P+0x16)),'vx %.2f→%.2f vy %.2f→%.2f'%(V(w,a),V(q,a),Y(w,a),Y(q,a)),'耐久',u(w,a+0x24),u(q,a+0x24),'係 %X→%X'%(u(w,a),u(q,a))) for a in L if abs(s16(u(q,a+0x16))-s16(u(q,P+0x16)))<60]
        print(f,'自機 傷',hp-hq,'vx %.2f→%.2f vy %.2f→%.2f'%(V(w,P),V(q,P),Y(w,P),Y(q,P)),near,flush=True); n+=1
    if hq<100: e.data.memory.assign(0x7E0E24,'<u2',200)
print('最高の横の速さ',mx,'自機の箱 C2:%04X'%u(q,0xE20),'足と縦 C2:%04X'%u(q,0xE22))
for t,c in sorted(C.items(),key=lambda q:-q[1][0]): print('自機の係と状態',t,'f',c[0],'敵との間の最小',c[1],'最高の速さ %.2f'%c[2])
