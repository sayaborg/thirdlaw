from stages import *
import stages, leynos_bg_all as B
e=stages.Emu('l'); st=open('st_s7_exit.bin','rb').read(); res=[]
for ty in range(150,580,20):
    e.load(st); e.run(1); mx=0; t7=None; seen={}
    for f in range(3000):
        m=mem(e); cx,cy=w16(m,0xF096),w16(m,0xF098); task=w16(m,0x8000)<<16|w16(m,0x8002)
        if task==0xEB0E: t7=f; break
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        for a in list(range(0xB05C,0xB1E8,0x2C))+list(range(0xB3A0,0xB710,0x2C)):
            h=w16(m,a)
            if h and h not in seen: seen[h]=f
        k=['RIGHT']
        if cy<ty-3: k.append('DOWN')
        elif cy>ty+3: k.append('UP')
        if f%8<4: k.append('A')
        if f%45<2: k.append('C')
        e.step(k); mx=max(mx,cx)
    res.append((ty,mx,t7)); 
    if t7 is not None:
        print('高さ',ty,'で 7b に入った（f',t7,'）。見えた物体:',' '.join('$%04X'%h for h in seen)); st7=e.save(); break
print(res)
if res[-1][2] is not None:
    log=[]; last=None; flags0=None; seen={}
    for f in range(9000):
        m=mem(e); cx,cy=w16(m,0xF096),w16(m,0xF098); task=w16(m,0x8000)<<16|w16(m,0x8002)
        if task!=last and (task in MAIN or task in SETUP or task==0x19BE0): log.append('f%d 仕事 %X 画面 %d,%d'%(f,task,cx,cy))
        last=task
        if f==300: open('st_scene7b.bin','wb').write(e.save()); e.img().save('/tmp/view/s7b.png')
        fl=(w16(m,0xB750),w16(m,0xF0BC),w16(m,0xF0BA),w16(m,0xB71E)<<16|w16(m,0xB720))
        if fl!=flags0: log.append('f%d 画面 %d,%d：成功の旗 %d 出やすさ %d くじ %X 重力 %X'%((f,cx,cy)+fl)); flags0=fl
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        for a in list(range(0xB05C,0xB1E8,0x2C))+list(range(0xB3A0,0xB558,0x2C)):
            h=w16(m,a)
            if h and h not in seen: seen[h]=(f,cx,cy,int(m[a+0x14]),int(m[a+0x15]))
            if h==0x6A18 and f>1500 and int(m[a+0x14])<128: e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF); log.append('f%d 番人（$6A18）の耐久力を負に書きかえた'%f) if not any('番人' in l for l in log) else None
        e.step((['RIGHT'] if f<600 else [])+(['A'] if f%8<4 else [])+(['C'] if f%45<2 else []))
        if task in SETUP and task!=0xF140: break
    print('\n'.join(log)); print('物体:',' '.join('$%04X(f%d 画面%d,%d 耐%d 操%d)'%((h,)+v) for h,v in sorted(seen.items(),key=lambda kv:kv[1][0]))[:600])
