# レイノス2：味方の艦の砲台（任務 5 $060A822C、任務 6 $060AEBF8）を探し、置き場所・向き・撃つ間・弾を測る（検証 334 章）
# 使い方：python3 romtools/scratch/verify/l2shipgun.py 状態 [f の数] [的の横 px]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
OT=0x06018824; e=Sat(); e.run(2); e.load((SATURN_SAVE / (sys.argv[1] + '.st')).read_bytes()); e.run(1); N=int(sys.argv[2]) if len(sys.argv)>2 else 1200
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
isg=lambda h:0x060A822C<=h<0x060A8500 if m==5 else 0x060AEBF8<=h<0x060AEE80
for _ in range(60):   # 止めの会話を START で送る
    if not e.peek16(0x06018A58)&0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
m=e.peekL8(0x002FFC19)+1; P=OT+360
g=[n for n in range(4,254) if isg(L(OT+120*n+4))]; print(sys.argv[1],'任務',m,'砲台',len(g))
for n in g:
    o=OT+120*n; print(' 物',n,'自機から',(s16(e.peek16(o+0x20))-s16(e.peek16(P+0x20)))/16,(s16(e.peek16(o+0x22))-s16(e.peek16(P+0x22)))/16,'耐久',e.peek16(o+0x1C),'装甲',e.peek16(o+0x1E),'添え値',e.peek16(o-36+4))
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v): W16(a,v>>16); W16(a+2,v&65535)
T=int(sys.argv[3]) if len(sys.argv)>3 else None   # 的（R14 $060A013C）を自機から横 T px・縦 -100 px に出し、毎 f そこへ戻す
if T is not None:
    r1=0x0601ADF8; W32(r1+32,0); W32(r1+76,0); W16(r1+68,(0x4000+T*16)&65535); W16(r1+70,0x4000-100*16); W16(r1+16,0); W32(r1+40,0x060A013C); e.step([]); e.run(3)
tg=[n for n in range(81,113) if 0x060A013C<=L(OT+120*n+4)<0x060A0600]; print('的',tg,'会話 %X'%e.peek16(0x06018A58),'カメラ',e.peek16(0x06018A0C+8),['%X'%L(OT+120*t+4) for t in tg])
bl=collections.defaultdict(list); seen=set()
st=collections.defaultdict(list); shots=collections.defaultdict(list); pv={}; hp0={n:e.peek16(OT+120*n+0x1C) for n in g}
for f in range(N):
    e.poke8(P+0x1C,2); e.poke8(P+0x1D,188); e.step([])
    for t in tg:
        q=OT+120*t; W16(q+0x20,(s16(e.peek16(P+0x20))+T*16)&65535); W16(q+0x22,(s16(e.peek16(P+0x22))-100*16)&65535); W16(q+0x1C,200)
    now={n for n in range(4,244) if 0x06035200<=L(OT+120*n+4)<0x06035400}
    for n in now-seen:
        q=OT+120*n; bl[f].append((n,(s16(e.peek16(q+0x20))-s16(e.peek16(P+0x20)))//16,(s16(e.peek16(q+0x22))-s16(e.peek16(P+0x22)))//16))
    seen=now
    for n in g:
        o=OT+120*n; c=e.peek8(o+10); k=L(o-36+28)
        if c==20 and pv.get(n,(0,0))[0]!=20 or (c==20 and False): shots[n].append(f)
        if pv.get(n,(0,0))[1]!=k: st[n].append((f,'%X'%(k&0xFFFF),s16(e.peek16(o+0x14))))
        pv[n]=(c,k)
for n in g: print(' 物',n,'段',st[n][:8],'数えが 20 に戻った f',shots[n][:14],'角',s16(e.peek16(OT+120*n+0x14)),'耐久',hp0[n],'→',e.peek16(OT+120*n+0x1C),'処理 %X'%L(OT+120*n+4))
print('弾の出た f：[枠, 自機からの横, 縦]',[(f,v) for f,v in sorted(bl.items())][:14])
