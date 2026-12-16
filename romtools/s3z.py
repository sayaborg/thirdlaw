from s3obs3 import *
e.load(open('st_s3_k44.bin','rb').read())
class L3:
    f=0
    def tick(s,r):
        s.f+=1
        if s.f%150==0: print('   f',s.f,'自機',ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),'画面',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'上限',rd16(r,0x19c4),'下限',rd16(r,0x19c6),'固定',rd16(r,0x19c8),'$3ce',r[0x3ce],[(x[1],x[2],x[3]) for x in enemies(r)][:4])
ims=[]
goto((1500,2890),log=L3(),shots=(150,ims),maxf=2400)
sheet(ims,'/tmp/s3z.png',cols=6,scale=0.5); open('st_s3_preboss.bin','wb').write(e.save())
