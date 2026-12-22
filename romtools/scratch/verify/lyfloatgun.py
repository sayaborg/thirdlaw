# レイノス：浮いて撃つ敵 $2EEA の撃ち方を実機で測る（検証 380 章）。自機の耐久は保つ。
# 敵が出たら、自機から見た高さ（DY px、上が正）を毎 f 書きこみ、撃った f の全体の時計 & $FF、弾の出る所（敵から px、縦は下が正）、速さ、威力、
# 「進む向き（速さの符号）」と「自機のいる側」が同じかを出す。DY に x を書くと高さは書かない（自然のまま）。
# 使い方：python3 romtools/scratch/verify/lyfloatgun.py 状態 DY [f 数]
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import emu,mem,w16,s32,D,SLOTS
st,dy=sys.argv[1:3]; N=int(sys.argv[3]) if len(sys.argv)>3 else 2400
e=emu(); e.load(open(D+st+'.bin','rb').read()); put=lambda a,v:e.data.memory.assign(0xFF0000+a,'>u2',v&0xFFFF)
beat={}; same=diff=0; shots=[]; nfl=0
for f in range(N):
    m=mem(e); hp=m[0xB044]; 
    if f==0: hp0=int(hp)
    e.data.memory.assign(0xFFB044,'|u1',hp0)
    fl=[a for a in SLOTS if a>=0xB3A0 and w16(m,a)==0x2EEA]
    if dy!='x':
        for a in fl: put(a+8,(w16(m,0xB038)-int(dy)))
    pre={a:(s32(m,a+0xC),s32(m,a+8),s32(m,a+0x1E)) for a in fl}; before={a:w16(m,a) for a in SLOTS}
    e.step([]); m=mem(e); ck=w16(m,0x804C); px=s32(m,0xB03C)
    for a in fl:
        if w16(m,a)!=0x2EEA: continue
        x=s32(m,a+0xC); v=s32(m,a+0x1E); k=(v>0)==(px>x); same+=k; diff+=not k
        nfl+=1
        if ck&0x5F==0: kk=('向き＝自機の側' if k else '逆','横16px以上' if abs(px-x)>=16 else '近い'); beat.setdefault(kk,[0,0])[0]+=1; last=kk
    for a in SLOTS:
        if w16(m,a)==0x6ED4 and before[a]!=0x6ED4 and fl:
            x,y=s32(m,a+0xC),s32(m,a+8); b=min(fl,key=lambda q:abs(s32(m,q+0xC)-x)+abs(s32(m,q+8)-y)); bx,by=s32(m,b+0xC),s32(m,b+8)
            if abs(abs(x-bx)-12)<.1 and any(abs(y-by-q)<.1 for q in (-4,-12)):   # この敵の弾だけ（ほかの物の弾は出る所が違う）
                kk=('向き＝自機の側' if (s32(m,b+0x1E)>0)==(px>bx) else '逆','横16px以上' if abs(px-bx)>=16 else '近い'); beat.setdefault(kk,[0,0])[1]+=1
                shots.append((f,'時計&FF=%d'%(ck&255),'出 (%.1f,%.1f)'%(x-bx,y-by),'速 (%.3f,%.3f)'%(s32(m,a+0x1E),s32(m,a+0x22)),'威 %d'%m[a+0x13],'自機−敵 (%d,%d)'%(px-bx,s32(m,0xB038)-by),'敵 vx %.3f'%s32(m,b+0x1E)))
print(st,'DY',dy,'敵のいた f の和',nfl,'進む向き＝自機の側',same,'逆',diff,'弾',len(shots)); print('  拍子（時計&5F＝0）の f の敵の数と、出た弾の数：',beat); [print(' ',*s) for s in shots[:14]]
