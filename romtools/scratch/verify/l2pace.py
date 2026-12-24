# レイノス2：物の数え $0601880F が 1 f に 1 進まない間を、出来事ごとに見る（検証 567 章）。使い方：python3 l2pace.py 状態:出来事 …
#  出来事：me（自機がやられる）・枠の番号（その物の耐久を負にする）・all（敵の枠 81〜112 を全部）。会話は START で送る
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); OT=0x06018824; w=e.peek16; L=lambda a:w(a)<<16|w(a+2)
for q in sys.argv[1:]:
    st,ev=q.split(':'); e.load(open('/home/claude/rom/saturn_save/'+st+'.st','rb').read()); e.run(1); o=[]; tk=[]; p=e.peek8(0x0601880F)
    for f in range(560):
        if f<120 or ev!='me': e.poke8(0x060189A8,2); e.poke8(0x060189A9,188)
        elif f==120: e.poke8(0x060189A8,255); e.poke8(0x060189A9,156)
        if f==120 and ev!='me':
            for n in (range(81,113) if ev=='all' else [int(ev)]):
                if L(OT+120*n+4) and 0<w(OT+120*n+0x1C)<32768: e.poke8(OT+120*n+0x1C,255); e.poke8(OT+120*n+0x1D,255)
        t=w(0x06018A58); e.step(['START'] if t and f%16<2 else []); c=e.peek8(0x0601880F); o.append((c-p)&255); tk.append(t>0); p=c
    print(st,ev,'20 f ごとの拍',[sum(o[i:i+20]) for i in range(0,560,20)],'会話の f',[sum(tk[i:i+20]) for i in range(0,560,20)],flush=True)
