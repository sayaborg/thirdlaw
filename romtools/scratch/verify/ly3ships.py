# レイノス 3 面目：自機が何もしない時に、味方の艦 3 隻（処理 $49AE、番号 ＋$2A）の耐久（＋$14）がいつ減るかを実機で見る（検証 384 章）。自機は無敵（$B044 を毎 f 満タン）。
#  python3 ly3ships.py [始めに待つ f 数＝乱数を変える] [f 数 14100] [横 縦＝自機を十字ボタンでこの地図の点（px）のそばに保つ]
#  （何も押さないと、出た時の勢いのまま右の端まで流れる。試作は押さなければ止まる＝K の決定なので、比べる時は点を渡す）
import os,sys; R=os.path.dirname(os.path.abspath(__file__))+'/../../..'; sys.path[:0]=[R+'/romtools',R+'/romtools/scratch/verify']
from leynos_watch import mem,w16,s32,D,SLOTS,Emu,sb
e=Emu('l'); e.load(open(D+'st_stage3_play.bin','rb').read()); prev={}; hold=lambda: e.data.memory.assign(0xFFB044,'|u1',16)
for _ in range(int(sys.argv[1]) if len(sys.argv)>1 else 0): hold(); e.step([])
out=[]; at=[int(v) for v in sys.argv[3:5]]; keys=[]
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 14100):
    hold(); e.step(keys); m=mem(e); now={}
    if at:
        x=s32(m,0xB03C)+w16(m,0xF096)+40*s32(m,0xB04E); y=s32(m,0xB038)+w16(m,0xF098)+40*s32(m,0xB052)   # 行きすぎる分（40 f ぶん）を先に足す
        keys=(['LEFT'] if x>at[0]+8 else ['RIGHT'] if x<at[0]-8 else [])+(['UP'] if y>at[1]+8 else ['DOWN'] if y<at[1]-8 else [])
        if f%1000==999: out.append(f'({f} 自機 {s32(m,0xB03C)+w16(m,0xF096):.0f},{s32(m,0xB038)+w16(m,0xF098):.0f})')
    for a in SLOTS:
        if w16(m,a)==0x49AE: now[a]=(w16(m,a+0x2A)//4+1,sb(m[a+0x14]))
    for a,v in now.items():
        if a not in prev or prev[a]!=v: out.append(f'{f} 艦{v[0]} {v[1]}')
    for a,v in prev.items():
        if a not in now: out.append(f'{f} 艦{v[0]} いなくなった（処理 {w16(m,a):X}）')
    prev=now
print(' | '.join(out)); print('終わり f',f,'時計 %d'%w16(m,0x804C),'残り',list(prev.values()),'自機',sb(m[0xB044]))
