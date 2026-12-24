"""検証 581：レイノス2 任務 7 の QZ へ自機を飛ばして近づけ、芯を倒したあとの画面を並べる（/tmp/l2qz.png。原作の絵なので外へ出さない）。 python3 -W ignore l2qzpix.py [近づく最大 f]"""
import sys; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat
from PIL import Image
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_go_m7.st','rb').read()); e.run(1)
L=lambda a:e.peek16(a)<<16|e.peek16(a+2); S=lambda v:v-65536 if v>32767 else v
def W16(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
B=0x06018824; P=lambda n:(S(e.peek16(B+120*n+0x20))/16-1024,S(e.peek16(B+120*n+0x22))/16-1024)
c=[0]; N=100   # 芯は物 100（83 章）
way=lambda:(['RIGHT'] if P(N)[0]>60 else ['LEFT'] if P(N)[0]<-60 else [])+(['UP'] if P(N)[1]<-50 else ['DOWN'] if P(N)[1]>50 else [])
def run(b): c[0]+=1; W16(0x060189A8,700); e.step(b+(['A'] if c[0]%40<3 else []))
for f in range(int(sys.argv[1]) if len(sys.argv)>1 else 500):
    x,y=P(N)
    if abs(x)<150 and abs(y)<90: break
    run((['RIGHT'] if x>100 else ['LEFT'] if x<-100 else [])+(['UP'] if y<-60 else ['DOWN'] if y>60 else []))
print('近づいた f',f,P(N))
old=0; W16(B+120*N+0x1C,0); I=[]; F=[4,30,60,100,140,180,220,240,250,260,280,310,340,400,520,700]; old=L(B+120*100+4)
for f in range(1,max(F)+1):
    N=99 if f>2 else 100; run(way()); h=L(B+120*100+4)
    if h!=old: print('  f%d 芯 %X→%X'%(f,old,h)); old=h
    if f%60==0: print('  f%d'%f,[round(v) for v in P(N)],'99 の処理 %X'%L(B+120*99+4),'光',sum(L(B+120*n+4)==0x06034E78 for n in range(330)),'敵の枠',sum(L(B+120*n+4) not in(0,0x06034FB8) for n in range(81,113)))
    if f in F: I.append(e.img().convert('RGB').copy())
m=Image.new('RGB',(1600,284))
for i,q in enumerate(I): m.paste(q.resize((198,140)),(i%8*200,i//8*142))
m.save('/tmp/l2qz.png')
