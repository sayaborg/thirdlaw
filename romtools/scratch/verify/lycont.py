# レイノス：コンティニューの数の始めの値と、0 になったとき、得点の扱い（検証 337 章）。使い方：python3 romtools/scratch/verify/lycont.py 状態 [回数]
import sys; sys.path[:0]=['romtools']
import numpy as np
from leynos_watch import emu,mem,w16,D
from PIL import Image
e=emu(); e.load(open(D+sys.argv[1]+'.bin','rb').read()); e.run(60); N=int(sys.argv[2]) if len(sys.argv)>2 else 5
M=lambda: np.array(mem(e),dtype='u1'); S=lambda m:'面 %d 係 %04X%04X 得点 %04X%04X 合計 %s'%(w16(m,0x805A),w16(m,0x8000),w16(m,0x8002),w16(m,0x808E),w16(m,0x8090),m[0xFFA2-0:0xFFAA].tobytes().hex())
ims=[]; snap=[]; snap0=M()
for r in range(N):
    m=M(); print(r,'前',S(m)); e.data.memory.assign(0xFF0000+0xB044,'|u1',255)
    for f in range(2950): e.step([])
    m=M(); snap.append(m); ims.append(Image.fromarray(e.em.get_screen())); print('   GAME OVER のあと',S(m))
    e.run(4,['START'])
    for f in range(4000):   # 説明・装備の画面を C と START で送り、面の係 $EA56 に戻るまで
        e.step([['C'],['START']][f//40%2] if f%40<3 else []); m=M()
        if f>300 and w16(m,0x8000)==0 and w16(m,0x8002)==0xEA56 and w16(m,0x8076)>2: break
    print('   やり直し f',f,S(M()))
w,h=ims[0].size; o=Image.new('RGB',(w*len(ims),h)); [o.paste(i,(k*w,0)) for k,i in enumerate(ims)]; o.save('/tmp/lycont.png')
g=np.array(snap)
print('1 ずつ減る番地',[hex(a) for a in range(0x10000) if all(int(g[i][a])-int(g[i+1][a])==1 for i in range(min(2,len(g)-1))) and len(g)>2 and (True)][:20])
