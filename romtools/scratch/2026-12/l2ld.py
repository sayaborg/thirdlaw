import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np, glob, os
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_body1_b.st','rb').read()); e.run(5)
raw=np.frombuffer(e.ram(),np.uint8).reshape(-1,2)[:,::-1].reshape(-1).tobytes()   # 正しい並びに直す
hi=raw[0x100000:]; lo=raw[:0x100000]
for f in sorted(glob.glob('/home/claude/work/l2/disc/**/*',recursive=True)):
    if not os.path.isfile(f): continue
    d=open(f,'rb').read()
    if len(d)<4096: continue
    key=d[0x800:0x840]
    for nm,mem,base in (('H',hi,0x06000000),('L',lo,0x00200000)):
        i=mem.find(key)
        if i>=0:
            st=i-0x800; n=0
            while n<len(d) and st+n<len(mem) and mem[st+n]==d[n]: n+=1
            same=sum(1 for k in range(0,min(len(d),len(mem)-st),97) if mem[st+k]==d[k])/max(1,len(range(0,min(len(d),len(mem)-st),97)))
            print(os.path.relpath(f,'/home/claude/work/l2/disc'),nm,hex(base+st),'size',hex(len(d)),'same %.2f'%same)
print('---')
for f in ('DIR04/A.BIN','BANK00.BIN','DIR04/PROGRAM/MAIN2.BIN'):
    d=open('/home/claude/work/l2/disc/'+f,'rb').read()
    for off in (0x100,0x1000,0x4000,0x8000,0x10000,0x18000):
        if off+48>len(d): continue
        for nm,mem,base in (('H',hi,0x06000000),('L',lo,0x00200000)):
            i=mem.find(d[off:off+48])
            if i>=0: print(f,'off',hex(off),nm,hex(base+i-off))
# 動きの値の並び 0x06025326 を指す定数を、主記憶の中から探す
import struct
for tgt in (0x06025326,0x06025328,0x0602532A,0x06025300,0x06018960):
    p=struct.pack('>I',tgt); i=hi.find(p); c=[]
    while i>=0 and len(c)<6: c.append(hex(0x06000000+i)); i=hi.find(p,i+1)
    print(hex(tgt),c)
