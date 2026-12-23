# レイノス2：構えた盾（19 番）に、敵の誘導弾 $06036528 を重ねると、盾と自機のどちらの耐久が減るか。爆発の傷も見る（検証 414 章）
# 使い方：python3 romtools/scratch/verify/l2shieldmsl.py [状態] [盾|体] [R：構える（既定）|-：構えない]
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
e=W.e; B=lambda n:W.OT+120*n; L=lambda a:e.peek16(a)<<16|e.peek16(a+2); S=lambda v:v-65536 if v&32768 else v
def P16(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
st=sys.argv[1] if len(sys.argv)>1 else 'l2_run_m1_4500'; to=sys.argv[2] if len(sys.argv)>2 else '盾'; K=[] if len(sys.argv)>3 and sys.argv[3]=='-' else ['R']
W.load(st+'.st'); e.run(1); use=None; last=None; ph=0
for f in range(700):
    if use is None:
        P16(0x060189A8,700)
        c=[n for n in range(81,160) if L(B(n)+4)==0x06036528]
        if c and f>20: use=c[0]; f0=f; last=(L(B(19)+4),e.peek16(B(19)+0x1C),E.g(164),0); print('始め 盾の処理 %08X 耐久 %d 自機 %d'%last[:3])
    if use and not ph:
        t=19 if to=='盾' else 3; p=L(B(t)+76); c=S(e.peek16(p)) if p else 0; c=-c if e.peek8(B(t)+14)&1 else c
        P16(B(use)+0x20,(e.peek16(B(t)+0x20)+c)&65535); P16(B(use)+0x22,(e.peek16(B(t)+0x22)+(S(e.peek16(p+4)) if p else 0))&65535)
        if L(B(use)+4)!=0x06036528: ph=1
    e.step(K+['A'] if e.peek16(0x06018A58)>>8 and f%20<2 else K)
    if use:
        if L(B(use)+4)!=0x06036528: ph=1
        v=(L(B(19)+4),e.peek16(B(19)+0x1C),E.g(164),ph)
        if v!=last: print('f',f-f0,'盾の処理 %08X 耐久 %d'%v[:2],'自機',v[2],'当たった' if ph else ''); last=v
        if f-f0>45: break
