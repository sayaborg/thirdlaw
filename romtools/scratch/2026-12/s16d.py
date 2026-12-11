import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
D='/home/claude/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(D+'st_sc16_play.bin','rb').read())
def R():
    r=e.ram(); return max(r.values(),key=len)
w=lambda r,a: r[a]|r[a+1]<<8
s=lambda v: v-65536 if v>32767 else v
seen={}
for f in range(320):
    e.step([]); r=R()
    for a in range(0x0400,0x1A00,2):
        h=w(r,a)
        if 0xF7F0<=h<=0xFFC0 and w(r,a+2) in (0x8283,0x8483):
            key=(a,h)
            if key not in seen: seen[key]=f; print('f',f,'時計',w(r,0x19c2),'slot %04X'%a,'処理 %04X'%h,'画面',s(w(r,a+0x22)),s(w(r,a+0x26)),'耐久',s(w(r,a+0x0a)),'速さ',round(s(w(r,a+0x19))/256,2),round(s(w(r,a+0x1d))/256,2))
