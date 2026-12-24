# レイノス：どの状態なら、耐久に負の値を書くと自機がやられるか（検証 563 章）。やられない状態で「やられた時」を測っていないかを見るため。使い方：python3 lydiestates.py
import sys,os,glob; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,D
e=emu(); ok=[]; ng=[]
for p in sorted(glob.glob(D+'st_*.bin')):
    n=os.path.basename(p)[:-4]
    try: e.load(open(p,'rb').read())
    except Exception as x: print(n,'読めない'); continue
    h0=w16(mem(e),0xB030); t0=w16(mem(e),0x8078); d=None
    for f in range(40):
        e.data.memory.assign(0xFFB044,'|u1',0xFF); e.step([]); m=mem(e); h=w16(m,0xB030)
        if h!=h0 and d is None: d=(f,'%04X'%h)
        h0=h if d is None else h0
    m=mem(e); (ok if d else ng).append((n,'%04X'%h0,d,'耐久 %02X'%m[0xB044]))
print('処理が替わる',len(ok)); [print(' ',*x) for x in ok]; print('替わらない',len(ng)); [print(' ',*x) for x in ng]
