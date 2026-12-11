import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
D='/home/claude/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(D+'st_sc16_play.bin','rb').read()); e.step([])
r=e.ram(); r=max(r.values(),key=len)
for a in (0x1504,0x17BC): print('%04X'%a,[ '%04X'%(r[a+i]|r[a+i+1]<<8) for i in range(0,0x3a,2)])
