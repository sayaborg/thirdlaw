# 検証 290：2 周目（$0605DE10 のビット 7）で任務 2 を始め、基地の中で種類 18（$060A920C）が出るかを見る（実。289.2 の【未】）
#  1. leynos2_begin.py と同じ送り方で、$0605DE10 に $81（2 周目の任務 2）、$0605DB5D に 2 を書きつづけて任務 2 を始める
#  2. 右へ 1500 f 進め（耐久を保つ）、leynos2_m2_base.py と同じ手順で基地の中へ運ぶ
#  3. 基地の中で 3000 f、出た物の処理を数える（種類 18 の $060A920C と、その子 $060A862C）
import sys, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; P=0x06018960
e=Sat(); e.run(2); e.load(open(SAVE+'l2_main_loaded.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
V=int(sys.argv[1],16) if len(sys.argv)>1 else 0x81
started=[False]
def run(n,keys=()):
    for i in range(n):
        if not started[0]: e.poke8(0x0605DE10,V); e.poke8(0x0605DB5D,2)
        e.step(keys)
        p=L(0x0602F95C)
        if not started[0] and 0x00200000<=p<0x00300000: started[0]=True; print('任務を始めた f',e.f,'$002FFC19',hex(e.peekL8(0x002FFC19)))
run(300)
for k in range(13): run(6,['B']); run(110)
for k in range(4): run(6,['B']); run(150)
for k in range(5): run(4,['DOWN']); run(14)
run(6,['B']); run(300)
for j in range(10):
    if started[0]: break
    run(6,['B']); run(100)
for f in range(1500): W16(0x060189A8,700); e.step(['RIGHT'] if f%20 else ['RIGHT','A'])
print('1500 f 後 $002FFC19',hex(e.peekL8(0x002FFC19)))
r1=0x0601ADF8
W32(r1+32,0); W32(r1+44+32,0); W16(r1+44+24,0x4000+100*16); W16(r1+44+26,0x4000-40*16); W16(r1+16,1); W32(r1+40,0x060A4190)
e.step([])
gate=[n for n in range(81,113) if 0x060A4190<=L(OT+120*n+4)<0x060A4700]
for f in range(30): e.step([])
for n in gate: W16(OT+120*n+0x1C,0)
for f in range(600): W16(0x060189A8,700); e.step([])
for X,Y,N in ((2700,300,200),(3300,300,200),(3900,300,200),(4300,300,600),(4300,300,400),(4320,400,800),(4800,400,300),(5300,400,300),(5800,400,300),(6100,400,400)):
    for f in range(N):
        if f<3: W32(P+0x9C,X*16); W16(P+0xA2,Y*16)
        W16(0x060189A8,700); e.step(['A'] if f%20<2 else ['B'] if 10<=f%20<12 else [])
print('基地の中 段階 %08X'%L(0x0601FDB8),'$002FFC19',hex(e.peekL8(0x002FFC19)),'出した数 F9CF',e.peek8(0x0602F9CF))
open(SAVE+'l2_m2_base_v%02X.st'%V,'wb').write(e.save())
c=collections.Counter(); prev={n:L(OT+120*n+4) for n in range(4,200)}; seen=collections.Counter()
for f in range(3000):
    W16(0x060189A8,700); e.step(['LEFT'] if (f//150)%2 else ['RIGHT'])
    for n in range(4,200):
        h=L(OT+120*n+4)
        if h and h!=prev[n]: c['%08X'%h]+=1
        if h in (0x060A920C,0x060A862C): seen[('%08X'%h,n)]+=1
        prev[n]=h
print('種類 18 とその子がいた（処理, 枠）→ f 数',dict(seen))
print('新しく出た物の処理（多い順 12）',c.most_common(12))
# 2 回目（引数 2 つ目 slot85）：作った状態 l2_m2_base_v<V> から 3000 f、種類 18 の枠 85 に物が出た回数と処理を数える（1 回目の数え方は子の段が移ると見のがすため）
