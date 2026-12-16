import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
D='/home/claude/thirdlaw/assets/original/romdata/states/'
def run(keys,label,n=3000,every=10,lo=0,hi=0):
    e=Emu('v'); e.load(open(D+'st_sc16_play.bin','rb').read())
    def R():
        r=e.ram(); return max(r.values(),key=len)
    w=lambda r,a: r[a]|r[a+1]<<8
    s=lambda v: v-65536 if v>32767 else v
    print('==',label); last=None; sts=[]
    for f in range(n):
        e.step(keys(f)); r=R(); st=w(r,0x14ca)
        if st!=last: sts.append((f,'%04X'%st)); last=st
        if lo<=f<hi and f%every==0 or f%600==0:
            print(f,'時計',w(r,0x19c2),'cam',w(r,0x19cc),s(w(r,0x19ce)),'画面',s(w(r,0x14ec)),s(w(r,0x14f0)),'速さ',round(s(w(r,0x14e3))/256,2),round(s(w(r,0x14e7))/256,2),'耐久',s(w(r,0x14d4)),'%04X'%st,'場面',r[0x19d0])
        if st==0 or r[0x19d0]!=16: print('終わり',f,'場面',r[0x19d0],'時計',w(r,0x19c2)); break
    print('状態の移り',sts[:40]); e.img().save('/tmp/s16_%s.png'%label)
run(lambda f:[], 'idle', lo=240,hi=380)
for k in ('B','Y','A','X','L','R'):
    run(lambda f,k=k:[k] if f%40<20 else [], 'tap'+k, n=700, lo=10**9)
