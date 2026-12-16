# 各面を「右へ進む・無敵」で自動で進めて、起きたことを記録する（出てきた物体の処理、場面の切り替わり、旗）。実測用。
import sys, json
from stages import *
import stages
def run(n, maxf=26000, keys=('RIGHT',), shots_every=1500, hold_hp=True, tag=''):
    e,f0=jump(n)
    for k in range(900): e.step(['C'] if k%30<3 else [])
    seen={}; log=[]; ims=[]; last_task=None; flags0=None; f=0; saved=set()
    while f<maxf:
        m=mem(e); task=w16(m,0x8000)<<16|w16(m,0x8002)
        if task==0x12872: e.step(['START'] if f%60<3 else []); f+=1; continue
        if hold_hp: e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        k=list(keys)
        if f%90<25: k.append('B')
        if f%8<4: k.append('A')
        if f%45<2: k.append('C')
        e.step(k); f+=1
        if task!=last_task:
            log.append('f%d 面の経過 %d：仕事 %X、画面 %d,%d'%(f,w16(m,0x8076),task,w16(m,0xF096),w16(m,0xF098))); last_task=task
            if task in MAIN and task not in saved: saved.add(task); open('st_auto%d_%X.bin'%(n+1,task),'wb').write(e.save())
        fl=(w16(m,0xB750),w16(m,0x8082),w16(m,0x8084),w16(m,0x8086),w16(m,0x8078),w16(m,0xB75E),w16(m,0xF0BC),w16(m,0xF0BA))
        if fl!=flags0: log.append('f%d 面の経過 %d 画面 %d,%d：成功の旗 %d、$8082=%d $8084=%d $8086=%d $8078=%d $B75E=%d、出やすさ %d、くじ %X'%((f,w16(m,0x8076),w16(m,0xF096),w16(m,0xF098))+fl)); flags0=fl
        for a in list(range(0xB030,0xB1E8,0x2C))+list(range(0xB3A0,0xB710,0x2C)):
            h=w16(m,a)
            if h and h not in seen and a!=0xB030:
                seen[h]=dict(f=f,sf=w16(m,0x8076),cam=[w16(m,0xF096),w16(m,0xF098)],side='自機側' if a<0xB1E8 else '敵側' if a<0xB558 else '弾ほか',x=w16(m,a+0xC),y=w16(m,a+8),hp=int(m[a+0x14]),pilot=int(m[a+0x15]))
        if f%shots_every==0: ims.append(e.img())
        if task in (0x19BE0,) or (task in SETUP and f>2000 and task!=SETUP[n]): break
    m=mem(e); log.append('終わり f%d：仕事 %X、画面 %d,%d、面の経過 %d、$807A=%d $B760=%d $B764=%d $B736=%d $B738=%d'%(f,last_task,w16(m,0xF096),w16(m,0xF098),w16(m,0x8076),w16(m,0x807A),w16(m,0xB760),w16(m,0xB764),w16(m,0xB736),w16(m,0xB738)))
    if ims: sheet(ims,6,'/tmp/view/auto%d%s.png'%(n+1,tag),0.5)
    json.dump(dict(log=log,seen={'%04X'%k:v for k,v in seen.items()}),open('auto%d%s.json'%(n+1,tag),'w'),ensure_ascii=False)
    return log,seen
if __name__=='__main__':
    n=int(sys.argv[1])-1; keys=tuple(sys.argv[2].split(',')) if len(sys.argv)>2 and sys.argv[2] else ()
    log,seen=run(n,int(sys.argv[3]) if len(sys.argv)>3 else 26000,keys)
    print('\n'.join(log))
    print('出てきた物体の処理（初めて見えた時）:')
    for h,v in sorted(seen.items(), key=lambda kv: kv[1]['f']): print('  $%04X %s f%d 画面%s 位置(%d,%d) 耐久%d 操縦%d'%(h,v['side'],v['f'],v['cam'],v['x'],v['y'],v['hp'],v['pilot']))
