from inject import *
import random
random.seed(1)
e.load(open('st_v2.bin','rb').read()); e.run(20)
best=0; bestf=0; mode=0; mt=0; hit=None; f=0
def wx(r): return rd16(r,0x1bc)+rd16(r,0x14ec)
saves=[]
while f<16000:
    r=R(); dl=(rd16(r,0x3ce)&0xff)==1
    if dl: keys=['B'] if f%8<4 else []
    else:
        keys=['RIGHT','Y']
        if mode==0:
            if (f//50)%2==0: keys.append('B')
        elif mode==1: keys.append('B')            # 跳び続ける（ブースト）
        elif mode==2: keys=['LEFT','B'] if mt<40 else ['RIGHT','B']
        elif mode==3: keys=['RIGHT','DOWN','B'] if f%20<10 else ['RIGHT','DOWN']   # 下へ降りる
        elif mode==4: keys=['RIGHT','A']
    e.step(keys); w16(0x14d4,232); f+=1; mt+=1
    r=R(); x=wx(r)
    if x>best+2: best=x; bestf=f; 
    if f-bestf>150 and mt>120: mode=random.choice([0,1,2,3,4]); mt=0
    if f-bestf>1500 and saves: 
        pass
    if f%500==0: print(f,'x',x,'best',best,'cam',rd16(r,0x1bc),rd16(r,0x1be),'mode',mode,flush=True)
    if any(rd16(r,s)==0xa9d0 for s in range(0x1504,0x17bc,0x3a)): print('BOSS at frame',f,'cam',rd16(r,0x1bc),rd16(r,0x1be)); open('st_boss_real.bin','wb').write(e.save()); break
    if best>4800 and not saves: saves.append(1); open('st_bot_4800.bin','wb').write(e.save())
