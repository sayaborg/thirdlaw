import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); s16=lambda v:v-65536 if v>=32768 else v
prev={}; times=[]; hp=collections.Counter(); sp=[]; first={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    for n in range(81,113):
        a=OT+120*n
        if L(a+4)==0x060A5E24: hp[s16(e.peek16(a+0x1C))]+=1
    for k in range(113,300):
        b=OT+120*k; r=L(b)
        cur=(r, L(b+4))
        if r==0x060391F0 and L(b+4) in (0x06035374,0x06035380):
            x,y=s16(e.peek16(b+0x20))/16,s16(e.peek16(b+0x22))/16
            if prev.get(k,(0,))[0]!=r: times.append(f); first[k]=(f,x,y)
            elif k in first and f-first[k][0]==8: sp.append(round(((x-first[k][1])**2+(y-first[k][2])**2)**.5/8,2))
        prev[k]=cur
g=[b-a for a,b in zip(times,times[1:])]
print('shots',len(times),'gaps',g); print('speed',collections.Counter(sp).most_common(5)); print('hp',hp.most_common(5))
