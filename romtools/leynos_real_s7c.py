from stages import *
import stages, leynos_bg_all as B
e=stages.Emu('l'); e.load(open('st_s7_last.bin','rb').read()); e.run(1); log=[]; last=None; seen={}; flags0=None; ims=[]
for f in range(3400):
    m=mem(e); cx,cy=w16(m,0xF096),w16(m,0xF098); task=w16(m,0x8000)<<16|w16(m,0x8002)
    if task!=last:
        if task in MAIN or task in SETUP or task==0x19BE0: log.append('f%d 仕事 %X 画面 %d,%d'%(f,task,cx,cy))
        if task==0xEB0E and last!=0xEB0E and not any('7b' in l for l in log): log.append('7b に入った'); open('st_scene7b.bin','wb').write(e.save())
        last=task
    fl=(w16(m,0xB750),w16(m,0xF0BC),w16(m,0xF0BA),w16(m,0xB738),w16(m,0xB71E)<<16|w16(m,0xB720))
    if fl[4]==0 and flags0 and flags0[4]!=0: open('st_s7_exit.bin','wb').write(e.save())
    if fl!=flags0: log.append('f%d 画面 %d,%d：成功の旗 %d 出やすさ %d くじ %X 数え %d 重力 %X'%((f,cx,cy)+fl)); flags0=fl
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    for a in list(range(0xB05C,0xB1E8,0x2C))+list(range(0xB3A0,0xB558,0x2C)):
        h=w16(m,a)
        if h and h not in seen: seen[h]=(f,cx,cy,int(m[a+0x14]),int(m[a+0x15]))
        if h in (0x6A18,) and int(m[a+0x14])<128 and f%600==599: e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF); log.append('f%d 番人の耐久力を負に書きかえた'%f)
    k=['RIGHT']
    if f%90<30: k.append('B')
    if f%8<4: k.append('A')
    if f%45<2: k.append('C')
    e.step(k)
    if f%1600==0: ims.append(e.img())
    if task in SETUP and task!=0xF140 and f>100: break
ims.append(e.img()); sheet(ims,6,'/tmp/view/s7c.png',0.6)
print('\n'.join(log[-40:])); print('物体:',' '.join('$%04X(f%d 画面%d,%d 耐%d 操%d)'%((h,)+v) for h,v in sorted(seen.items(),key=lambda kv:kv[1][0]))[:900])
