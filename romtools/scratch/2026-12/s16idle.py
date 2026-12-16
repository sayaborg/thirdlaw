import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
import struct
D='/home/claude/thirdlaw/assets/original/romdata/states/'
def run(name,keys,label,n=2400):
    e=Emu('v'); e.load(open(D+name,'rb').read())
    def R():
        r=e.ram(); return max(r.values(),key=len) if isinstance(r,dict) else r
    def w(r,a): return r[a]|r[a+1]<<8
    def s(v): return v-65536 if v>32767 else v
    print('==',name,label); last=None
    for f in range(n):
        e.step(keys(f)); r=R()
        st=w(r,0x14ca)
        if f%120==0 or st!=last and (st in (0,) or last is None):
            print(f,'時計',w(r,0x19c2),'場面',r[0x19d0],'cam',w(r,0x19cc),s(w(r,0x19ce)),'19CA',w(r,0x19ca),'19C8',w(r,0x19c8),'自機 画面',s(w(r,0x14ec)),s(w(r,0x14f0)),'速さ',round(s(w(r,0x14e3))/256,2),round(s(w(r,0x14e7))/256,2),'耐久',s(w(r,0x14d4)),'処理 %04X'%st)
        if last and st==0: e.img().save('/tmp/s16dead_%s.png'%label); break
        last=st
        if f in(300,900,1500): e.img().save('/tmp/s16_%s_%d.png'%(label,f))
run('st_sc16_play.bin',lambda f:[], 'idle')
run('st_sc16_play.bin',lambda f:['RIGHT'], 'right')
