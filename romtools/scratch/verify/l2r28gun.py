# レイノス2：部隊の味方 R28（任務 1、$060AA878）・R29（任務 2）が撃つか。敵 R1 を味方の前に置き、弾の出た f と位置を測る（検証 334 章）
# 使い方：python3 romtools/scratch/verify/l2r28gun.py 状態 [f の数]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1]+'.st','rb').read()); e.run(1); N=int(sys.argv[2]) if len(sys.argv)>2 else 900
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v): W16(a,v>>16); W16(a+2,v&65535)
for _ in range(20):
    if not e.peek16(0x06018A58)&0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
P=OT+360; m=e.peekL8(0x002FFC19)+1; lo=0x060AA878 if m==1 else 0x060AD394
al=[n for n in range(9,19) if lo<=L(OT+120*n+4)<lo+0x700]; print(sys.argv[1],'任務',m,'味方',al,[('%X'%L(OT+120*n+4),(s16(e.peek16(OT+120*n+0x20))-s16(e.peek16(P+0x20)))//16) for n in al])
if not al: sys.exit()
# 味方の前 80 px・同じ高さに R1（$060A1D50）を出し、毎 f 戻す
a=al[-1]; o=OT+120*a; f0=-1 if e.peek8(o+14)&1 else 1; r1=0x0601ADF8
W32(r1+32,0); W32(r1+76,0); W16(r1+68,(e.peek16(o+0x20)+f0*80*16)&65535); W16(r1+70,e.peek16(o+0x22)); W16(r1+16,0); W32(r1+40,0x060A1D50); e.step([]); e.run(2); t=OT+120*81
print('的の処理 %X'%L(t+4)); seen={n for n in range(4,81) if 0x06035200<=L(OT+120*n+4)<0x06035400}; sh=[]; tr={}
for f in range(N):
    W16(P+0x1C,700); f0=-1 if e.peek8(o+14)&1 else 1; W16(t+0x20,(e.peek16(o+0x20)+f0*80*16)&65535); W16(t+0x22,e.peek16(o+0x22)); W16(t+0x1C,200); e.step([])
    now={n for n in range(4,81) if 0x06035200<=L(OT+120*n+4)<0x06035400}
    for n in now-seen:
        q=OT+120*n; sh.append((f,n,(s16(e.peek16(q+0x20))-s16(e.peek16(o+0x20)))//16,(s16(e.peek16(q+0x22))-s16(e.peek16(o+0x22)))//16))
        tr.setdefault(f,(n,[]))
    for g,(n,l) in tr.items():
        if len(l)<6 and n in now and f<g+6: l.append((s16(e.peek16(OT+120*n+0x20)),s16(e.peek16(OT+120*n+0x22))))
    seen=now
print('弾 (f, 枠, 味方からの横・縦 px)',sh[:20],len(sh),'間',[y[0]-x[0] for x,y in zip(sh,sh[1:])][:20])
print('味方から出た弾の速さ（px/f。世界の位置の差÷16）',[(g,[(round((b[0]-a[0])/16,2),round((b[1]-a[1])/16,2)) for a,b in zip(l,l[1:])]) for g,(n,l) in tr.items() if any(q[0]==g and q[2]==0 for q in sh)][:4])
