import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1],'rb').read()
for keys in ([],['R']):
    e.load(st); e.run(2); hp=[]
    for k in range(1800): e.step(keys); hp.append(e.peek16(0x060189A8))
    print(keys, hp[::120])
    e.img().crop((0,0,352,60)).resize((704,120)).save('shh%d.png'%len(keys))
