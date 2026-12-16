# レイノス2：任務 3 を l2_go_m3.st から「撃って倒す」で通し、回ごとの相手・耐久力・試合の印を記録し、絵を集める（解析 18 の 12 章）。状態ファイルの置き場は各自の環境に合わせる
import sys, pickle; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
import leynos2_sprites as S
from saturn_emu import Sat
D='/home/claude/rom/saturn_save/'
acc=S.Acc(); acc.cnt,acc.votes,acc.keep=pickle.load(open('/tmp/l2spr_acc.pkl','rb'))
e=Sat(); e.run(2); e.load(open(D+'l2_go_m3.st','rb').read()); e.run(1)
def hp(): e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
def objs():
    out=[]
    for n in range(81,113):
        a=0x06018824+n*120
        if e.peek16(a+4)==0x060A: out.append((n,(e.peek16(a+4)<<16)|e.peek16(a+6),e.peek16(a+0x1C),(e.peek16(a+0x20)-0x4000)/16,(e.peek16(a+0x22)-0x4000)/16))
    return out
seen=set(); rnd=0; cur=None; cap=0; last=None
for t in range(40000):
    hp(); o=objs()
    for x in o:
        k=(x[0],x[1]>>8)
        if x[2]>=500 and x[0]!=cur:
            cur=x[0]; rnd+=1; cap=300; print('回',rnd,'t',t,'時間',e.peekL16(0x002FFC4C),'物体',x[0],'処理 %08X'%x[1],'耐久力',x[2],'印',e.peekL8(0x002FFC35),'位置',int(x[3]),int(x[4]),flush=True)
    keys=[]
    tg=[x for x in o if x[0]==cur]
    if cap>0:
        cap-=1; keys=['LEFT'] if (cap//75)%2 else ['RIGHT']
        if cap%10==0: acc.add(3,e.save(),'duelN%d+%d'%(rnd,cap),rnd)
        if cap==0: open(D+'l2_duelN_m3_r%d.st'%rnd,'wb').write(e.save())
    elif tg:
        a=0x06018824+cur*120
        if tg[0][2]>1: e.poke8(a+0x1C,0); e.poke8(a+0x1D,1)
        keys=['RIGHT' if tg[0][3]>0 else 'LEFT'] if abs(tg[0][3])>80 else []
        if t%8<4: keys.append('B')
    else:
        if cur is not None: print('   倒れた t',t,'時間',e.peekL16(0x002FFC4C),flush=True); cur=-1
        if t%8<4: keys.append('B')
    st=(e.peek16(0x06060656),e.peek16(0x0606065A))
    if st!=last: print('  状態',st,'t',t,flush=True); last=st
    e.step(keys)
    if rnd>=6 and cap==0 and cur==-1: break
print('終わり t',t)
pickle.dump((acc.cnt,acc.votes,acc.keep),open('/tmp/l2spr_acc.pkl','wb'))
e.img().save('/tmp/duelN_end.png')
