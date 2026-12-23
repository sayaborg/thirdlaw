# レイノス：敵が撃たれた f に出た物の処理と、その語（＋4）の並びを出す（検証 397 章）。自機が撃たれた画面は /tmp/lf2.png にだけ書く
import sys,collections; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import emu,mem,w16,s32,sb,SLOTS,D,bot_right
from PIL import Image
e=emu(); ims=[]
def new(m,p): return [(a,'%04X'%w16(m,a)) for a in range(0xA950,0xAE78,44) if w16(m,a) and w16(m,a)!=p.get(a)]
tr=collections.defaultdict(list); nh=collections.Counter(); pl=0
for st in('st_stage3_play.bin','st_stage2_play.bin'):
    e.load(open(D+st,'rb').read()); e.run(1); B=bot_right(True); prev={}; pd={}; k=0; live={}
    for f in range(1400):
        m=mem(e)
        if not k: e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        e.step(B(f,m) if not k else []); m=mem(e)
        hitE=any(a in prev and prev[a][0]==w16(m,a) and 0<sb(m[a+0x14])<prev[a][1] for a in SLOTS if 0xB3A0<=a<0xB558)
        for a in SLOTS: prev[a]=(w16(m,a),sb(m[a+0x14]))
        nn=[(a,h) for a in SLOTS for h in ['%04X'%w16(m,a)] if a<0xB030 or a>=0xB558 if h!='0000' and live.get(a)!=h]
        for a in SLOTS: live[a]='%04X'%w16(m,a)
        if hitE:
            for a,h in nn: nh[h]+=1
        for a in SLOTS:
            h='%04X'%w16(m,a)
            if h!='0000' and (a<0xB030 or a>=0xB558): tr[(st[:9],a,h)].append((f,'%04X'%w16(m,a+4)))
        if not k and sb(m[0xB044])<16 and pl<2: k=1; pl+=1
        if k:
            x,y=w16(m,0xB03C),w16(m,0xB038); ims.append(Image.fromarray(e.em.get_screen()).crop((x-28,y-28,x+28,y+28))); k+=1
            if k>12: k=0
print('敵が撃たれた f に出た物',nh.most_common(8))
top=[h for h,_ in nh.most_common(3)]
for h in top:
    L=[v for (s,a,hh),v in tr.items() if hh==h][:1]
    for v in L:
        # first run
        r=[v[0]]; 
        for q in v[1:]:
            if q[0]!=r[-1][0]+1: break
            r.append(q)
        print(h,'続いた f',len(r),[w for _,w in r][:40])
o=Image.new('RGB',(12*114,2*114))
for i,c in enumerate(ims[:24]): o.paste(c.resize((112,112),0),(i%12*114,i//12*114))
o.save('/tmp/lf2.png')
