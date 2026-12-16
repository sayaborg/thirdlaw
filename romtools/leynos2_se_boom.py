# レイノス2 の効果音を取り出す（解析 24）。CD の音の部分を 0 にしたディスクの写し（leynos2_quiet。リポジトリの外）で、押したとき・敵の耐久力（＋1C）を 0 にしたときと、何もしないときの差を録る。録った音は assets/original/ にだけ置く
import sys, wave
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(disc='/home/claude/rom/leynos2_quiet/Assault Suit Leynos 2 (Japan).cue')
st=open('/home/claude/rom/saturn_save/l2_m1_enemy.st','rb').read()
e.load(st)
c=[]
for n in range(64):
    b=0x06018824+n*120; hp=e.peek16(b+0x1C); ty=e.peek16(b)<<16|e.peek16(b+2)
    if hp and n!=3: c.append((n,hp,hex(ty)))
print(c)
def rec(kill,N=200):
    e.load(st); e.rec=True; e.aud=[]
    for i in range(N):
        if kill is not None and i==20: b=0x06018824+kill*120; e.poke8(b+0x1C,0); e.poke8(b+0x1D,0)
        e.step([])
    a=np.concatenate(e.aud).reshape(-1,2).astype(float); e.rec=False; return a
I=rec(None)
for n,hp,ty in c[:6]:
    a=rec(n); m=min(len(a),len(I)); d=(a[:m]-I[:m]).mean(1)
    e2=[int(np.sqrt((d[i:i+441]**2).mean())/100) for i in range(0,m-441,441*3)]
    print(n,hp,ty,' '.join(map(str,e2[:60])))
    np.save(f'l2/boom{n}.npy',d)
