import sys
from inject import e, R, rd16
from probe2 import w16
pats={'idle':lambda f:[], 'right':lambda f:['RIGHT']+(['Y'] if f%6<3 else [])+(['B'] if f%90<25 else []), 'left':lambda f:['LEFT']+(['Y'] if f%6<3 else []), 'jump':lambda f:(['B'] if f%50<28 else [])+(['Y'] if f%4<2 else [])}
N=int(sys.argv[1])
for fn in sys.argv[3:]:
    for pn in sys.argv[2].split(','):
        try: e.load(open(fn,'rb').read())
        except Exception as ex: print('読めない',fn); continue
        sc0=R()[0x19d0]; n=0
        for f in range(N):
            w16(0x14d4,256); e.step(pats[pn](f)); n+=1
            if rd16(R(),0x14ca)==0 and f>60: break
        print(fn,pn,'場面',sc0,'→',R()[0x19d0],'f',n)
