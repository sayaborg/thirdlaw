from s3obs3 import *
e.load(open('st_s5_end.bin','rb').read()); ims=[]
def st(note):
    r=R(); print(note,'場面',r[0x19d0],'時計',rd16(r,0x19c2),'自機 画面',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'敵',[('%04X'%rd16(r,sl),s16(rd16(r,sl+0xa)),s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))) for sl in range(0x1578,0x17bc,0x3a) if rd16(r,sl)],'ほか',[('%04X'%rd16(r,sl),s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))) for sl in range(0x17bc,0x1900,0x3a) if rd16(r,sl)])
def run(n,keys=()):
    for f in range(n):
        w16(0x14d4,256); e.step(list(keys))
        if f%60==0: ims.append(e.img().convert('RGB'))
st('前'); run(60,['DOWN']); st('下を 1 秒'); run(180,['DOWN']); st('下を 4 秒'); run(240); st('離して 4 秒')
r=R()
for sl in range(0x1578,0x17bc,0x3a):
    if rd16(r,sl)==0xD328: w16(sl+0xa,0xffff); print('  残った敵の耐久力を −1 に')
run(300); st('5 秒後'); run(600); st('15 秒後'); run(900,['B'] ); st('30 秒後')
sheet(ims,'/tmp/s5c.png',cols=8,scale=0.5)
