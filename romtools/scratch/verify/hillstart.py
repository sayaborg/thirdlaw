# レイノスの原作：横 X まで跳びながら行って 60 f 立ち（坂では滑り落ちる）、右へ歩く・撃つ・撃ちながら歩く時の 15・30・60・120 f の進み。使い方：python3 hillstart.py 状態 横[,…]（例 st_stage2_play 660,760,2340）。試作は tests/hill_start.js
import sys,warnings;warnings.filterwarnings('ignore');sys.path[:0]=['romtools','romtools/scratch/verify']
from emu import Emu;from leynos_watch import mem,w16,s32
e=Emu('l');e.load(open('assets/original/romdata/states/leynos/'+sys.argv[1]+'.bin','rb').read());e.step([])
def pos():m=mem(e);return w16(m,0xF096)+s32(m,0xB03C),w16(m,0xF098)+s32(m,0xB038)
def st(k):e.data.memory.assign(0xFFB044,'>u2',0x0F00);e.step(k)
for X in map(int,sys.argv[2].split(',')):
    n=0
    while pos()[0]<X and n<4000:st(['RIGHT']+(['B'] if X-pos()[0]>120 and n%60<30 else []));n+=1
    q=pos()
    for f in range(60):st([])
    a=pos();S=e.save()
    for nm,k,fire in (('歩く',['RIGHT'],0),('撃つ',[],1),('撃ち歩く',['RIGHT'],1)):
        e.load(S);st([]);T=[]
        for f in range(1,121):
            st(k+(['A'] if fire and f%12<8 else []));p=pos()
            if f in(15,30,60,120):T.append('(%.0f,%.0f)'%(p[0]-a[0],p[1]-a[1]))
        print(sys.argv[1],X,'立つ %.0f,%.0f → %.0f,%.0f'%(*q,*a),nm,*T,flush=True)
    e.load(S);st([])
