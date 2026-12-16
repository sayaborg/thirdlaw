import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_body1_b.st','rb').read()
def trial(name,script,n):
    e.load(st); e.run(30); seq=[]; last=None
    for i in range(n):
        e.step(script(i)); s=e.peek8(0x06018968+14)
        if s!=last: seq.append('%d@%d'%(s,i)); last=s
    print('%-12s'%name,' '.join(seq))
trial('stand',lambda i:[],20)
trial('walk',lambda i:['RIGHT'] if i<40 else [],70)
trial('jump tap',lambda i:['A'] if i<3 else [],100)
trial('jump hold',lambda i:['A'],140)
trial('boost',lambda i:['A'] if (i<3 or 30<=i<90) else [],140)
trial('dash',lambda i:['RIGHT']+(['R2'] if 20<=i<50 else []),90)
trial('guard(R)',lambda i:['R'] if 10<=i<40 else [],60)
trial('down',lambda i:['DOWN'] if 10<=i<40 else [],60)
trial('fire',lambda i:['B'] if 10<=i<40 else [],60)
trial('walk+jump',lambda i:['RIGHT']+(['A'] if 20<=i<24 else []),100)
trial('dash+jump',lambda i:['RIGHT','R2']+(['A'] if 30<=i<34 else []),110)
