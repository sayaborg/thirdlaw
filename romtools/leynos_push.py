# 画面の送りの止まり（$B778）を外したり、自機を画面の中で動かしたりして、面の途中の場面を実機で出す
import sys
from stages import *
import stages, leynos_bg_all as B
e=stages.Emu('l'); out='/home/claude/thirdlaw/assets/original/bg/'
def go(base, maxf, name, unlock=False, pushx=None, keys=('RIGHT',), stop_tasks=(), fire='A', kill=(), killcam=0):
    e.load(open(base,'rb').read()); e.run(1); last=None; seen={}; log=[]; lims=set(); f=0
    while f<maxf:
        m=mem(e); task=w16(m,0x8000)<<16|w16(m,0x8002); cx,cy=w16(m,0xF096),w16(m,0xF098)
        if task!=last:
            if task in MAIN or task in SETUP or task in (0x125B8,0x19BE0): log.append('f%d 仕事 %X 画面 %d,%d 面の経過 %d'%(f,task,cx,cy,w16(m,0x8076)))
            if task in MAIN and last is not None and task not in stop_tasks: pass
            if task in stop_tasks: 
                for k in range(200): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([])
                st=e.save(); open('st_scene%s.bin'%name,'wb').write(st); return st,log,seen
            last=task
        lims.add(w16(m,0xB778))
        if unlock: poke16(e,0xB778,0x7FFF)
        if pushx and cx>=pushx[0] and not seen.get(('pushed',0)):
            seen[('pushed',0)]=1; poke16(e,0xB03C,pushx[1]); poke16(e,0xB038,pushx[2]); log.append('f%d 自機を画面の (%d,%d) に置いた'%(f,pushx[1],pushx[2]))
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        k=list(keys) if not seen.get(('pushed',0)) else []
        if f%90<25 and not (pushx and cx>=pushx[0]): k.append('B')
        if f%8<4: k.append(fire)
        if f%45<2: k.append('C')
        e.step(k); f+=1
        for a in list(range(0xB05C,0xB1E8,0x2C))+list(range(0xB3A0,0xB558,0x2C)):
            h=w16(m,a)
            if h in kill and cx>=killcam and int(m[a+0x14])<128:
                e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF)
                if ('kill',h) not in seen: seen[('kill',h)]=1; log.append('f%d 画面 %d,%d：$%04X の耐久力を負に書きかえた'%(f,cx,cy,h))
            if h and h not in seen: seen[h]=(f,cx,cy,int(m[a+0x14]),int(m[a+0x15]))
    m=mem(e); log.append('終わり f%d 仕事 %X 画面 %d,%d、画面の止まり（$B778）に入っていた値 %s'%(f,last,w16(m,0xF096),w16(m,0xF098),sorted(lims)))
    e.img().save('/tmp/view/push_%s.png'%name)
    return None,log,seen
def show(name,r):
    st,log,seen=r; print('==',name, '成功' if st else '届かず'); print('\n'.join(log)); print('  物体:',' '.join('$%04X(f%d 画面%d,%d 耐%d 操%d)'%((h,)+v) for h,v in sorted([kv for kv in seen.items() if not isinstance(kv[0],tuple)],key=lambda kv:kv[1][0]))[:700])
    if st:
        try: B.draw(name,st,e,out+'leynos_s%s_fg.png'%name); e.load(st); e.run(1); e.img().save('/tmp/view/push_%s.png'%name)
        except Exception as ex: print('絵 ERR',ex)
if __name__=='__main__':
    for k in sys.argv[1:]:
        if k=='4c': show('4c',go('st_auto4_EAB2.bin',6000,'4c',pushx=(2170,290,40),stop_tasks=(0xEAC2,)))
        if k=='6b': show('6b',go('st_auto6_EADA.bin',9000,'6b',stop_tasks=(0xEAEA,),kill=(0x669C,0x6796),killcam=2800))
        if k=='7b': show('7b',go('st_auto7_EAFE.bin',16000,'7b',stop_tasks=(0xEB0E,),keys=('RIGHT','DOWN')))
