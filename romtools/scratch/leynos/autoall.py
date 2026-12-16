import sys, json
from autoplay import *
for n,keys,maxf in [(3,(),20000),(4,('RIGHT',),16000),(5,('RIGHT',),14000),(6,('RIGHT',),16000),(7,('RIGHT',),16000),(8,('RIGHT',),16000)]:
    log,seen=run(n-1,maxf,keys)
    print('==== 面',n)
    for l in log:
        if '成功の旗' in l or '終わり' in l or any(('仕事 %X'%t) in l for t in list(MAIN)+SETUP+[0x19BE0]): print(l[:150])
    print('  物体:', ' '.join('$%04X(%s f%d 耐%d 操%d)'%(h,v['side'][0],v['f'],v['hp'],v['pilot']) for h,v in sorted(seen.items(), key=lambda kv: kv[1]['f']))[:1500])
