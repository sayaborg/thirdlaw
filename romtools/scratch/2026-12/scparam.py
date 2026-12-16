import sys,glob,os
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); D='/home/claude/thirdlaw/assets/original/romdata/states/'
seen={}
for f in sorted(glob.glob(D+'st_*.bin')):
    try:
        e.load(open(f,'rb').read()); e.run(2)
        r=e.ram(); k=sorted(r)[0]; m=r[k]
        base=0x7E0000 if k>=0x7E0000 else 0
        w=lambda a:m[(0x7E0000+a)-k]|m[(0x7E0000+a)-k+1]<<8
        t=(w(0x1958),w(0x19E6),w(0x19E8),w(0x19EA),w(0x19EC),w(0x19EE),w(0x19F0))
        key=t
        if key not in seen: seen[key]=os.path.basename(f); print(os.path.basename(f),['%04X'%x for x in t], 'cam',w(0x19CC),w(0x19CE),'lim',w(0x19C8),w(0x19CA))
    except Exception as ex: print(f,'ERR',ex); break
