# 自機を画面の決まった位置からずらして書きこみ、画面を引っぱって進める（壁を無視して場面の切り替わりを見るため）。実測用の道具
from stages import *
import stages, leynos_bg_all as B
e=stages.Emu('l'); out='/home/claude/thirdlaw/assets/original/bg/'
def run(base, steps, name, maxf=6000, pre=0):
    e.load(open(base,'rb').read()); e.run(1+pre); last=None; seen={}; log=[]; ims=[]
    f=0; si=0
    while f<maxf and si<len(steps):
        m=mem(e); task=w16(m,0x8000)<<16|w16(m,0x8002); cx,cy=w16(m,0xF096),w16(m,0xF098); px,py=w16(m,0xB03C),w16(m,0xB038)
        tx,ty=steps[si]; wx,wy=cx+px,cy+py
        if task!=last:
            log.append('f%d 仕事 %X 画面 %d,%d 自機の地図上の位置 %d,%d'%(f,task,cx,cy,wx,wy)); 
            if task in MAIN and last is not None: open('st_drag_%s_%X.bin'%(name,task),'wb').write(e.save())
            last=task
        if task in MAIN:
            dx=max(-6,min(6,tx-cx)); dy=max(-6,min(6,ty-cy))   # 目標は画面の位置。画面の位置（$F096・$F098）を直接動かす
            if abs(tx-cx)<4 and abs(ty-cy)<4: si+=1; log.append('f%d 着いた 画面 %d,%d（自機の地図上の位置 %d,%d）'%(f,cx,cy,wx,wy))
            else: poke16(e,0xF096,cx+dx); poke16(e,0xF098,cy+dy)
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        e.step(['C'] if f%40<2 else []); f+=1
        for a in list(range(0xB05C,0xB1E8,0x2C))+list(range(0xB3A0,0xB558,0x2C)):
            h=w16(m,a)
            if h and h not in seen: seen[h]=(f,cx,cy,int(m[a+0x14]),int(m[a+0x15]))
        if f%400==0: ims.append(e.img())
    for k in range(300): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(['C'] if k%40<2 else [])
    m=mem(e); log.append('終わり f%d 仕事 %X 画面 %d,%d'%(f,w16(m,0x8000)<<16|w16(m,0x8002),w16(m,0xF096),w16(m,0xF098)))
    ims.append(e.img()); sheet(ims,6,'/tmp/view/drag_%s.png'%name,0.5)
    print('==',name); print('\n'.join(log)); print('  物体:',' '.join('$%04X(f%d 画面%d,%d 耐%d 操%d)'%((h,)+v) for h,v in sorted(seen.items(),key=lambda kv:kv[1][0])))
    return e
if __name__=='__main__':
    import sys
    R={'4b':('st_auto4_EAB2.bin',[(1000,560),(2000,560),(2200,560),(2300,600)],5000),
       '6a':('st_auto6_EADA.bin',[(1500,900),(2700,1300),(3200,1328)],5000),
       '7a':('st_auto7_EAFE.bin',[(1500,192),(4400,192),(5800,192)],6000)}
    for k in sys.argv[1:]: b,st,mf=R[k]; run(b,st,k,mf,300)
