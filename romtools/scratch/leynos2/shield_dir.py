import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1],'rb').read()
for turn in ([],['LEFT'],['RIGHT']):
  for keys in ([],['R']):
    e.load(st); e.run(2)
    if turn: e.run(3,turn)
    hp0=e.peek16(0x060189A8); hits=0; prev=hp0; loss=0
    for k in range(1200):
        e.step(keys); h=e.peek16(0x060189A8)
        if h<prev: hits+=1; loss+=prev-h
        prev=h
    print(turn, keys, 'loss', loss, 'hits', hits, 'face', e.peek16(0x06018960+0x10))
