# ヴァルケン場面 10：明るい扇形の外で、敵の絵（物の色 6）も 128 引かれて暗くなるか。画面の点の色を、色の表の 6 番（そのまま／各色から 128 を引いた物）と比べる
# 使い方：python3 romtools/scratch/verify/v10dark.py 状態 [フレーム数 キー]
import sys; sys.path[:0]=['romtools']
from emu import Emu
import snesgfx as G, numpy as np
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); e.run(2)
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 0): e.step(sys.argv[3].split('+'))
P=G.parse2(e.save()); im=np.array(e.img().convert('RGB')).astype(int); cg=P['cg'] if 'cg' in P else P['cgram']
def pal(n):
    o=[]
    for k in range(1,16):
        v=cg[128+16*n+k] if len(cg)==256 else cg[2*(128+16*n+k)]|cg[2*(128+16*n+k)+1]<<8
        o.append(tuple(v) if not isinstance(v,(int,np.integer)) else G.rgb555(int(v)))
    return o
for o in G.obj_list(P,3):
    if o['pal'] not in (0,1,6) or not (0<=o['x']<240 and 0<=o['y']<208): continue
    s=o['size'] if isinstance(o['size'],int) else o['size'][0]; b=im[o['y']+1:o['y']+1+s,o['x']:o['x']+s].reshape(-1,3)
    q=lambda c:tuple(int(v)>>3 for v in c); L={q(c) for c in pal(o['pal'])}; D={q([max(0,v-128) for v in c]) for c in pal(o['pal'])}; Z={(0,0,0)}; L-=Z; D-=Z
    n=[sum(q(c) in S for c in b) for S in (L-D,D-L)]; print('色',o['pal'],'位置',o['x'],o['y'],'大きさ',s,'そのままの色の点',n[0],'128 引いた色の点',n[1])
