# レイノス：面の始めにいる味方 3 機の画面の横・縦・処理を、動き出してから 20 f ごとに出す（検証 604 章、試作 640 の照らし）。使い方：python3 romtools/scratch/verify/lycrewpath.py 状態 押す釦 f の数
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,D
e=emu(); e.load(open(D+sys.argv[1]+'.bin','rb').read()); KEY=sys.argv[2]; S=(0xB05C,0xB088,0xB0B4); q=None; t=None
for f in range(int(sys.argv[3])):
    e.step([KEY] if KEY!='-' and f%30<6 else []); b=mem(e); p=[(s16(w16(b,a+12)),s16(w16(b,a+8)),'%04X'%w16(b,a)) for a in S]
    if t is None and q and any(u[0]!=v[0] for u,v in zip(p,q)): t=f
    q=q or p
    if t is not None and (f-t)%20==0: print(f-t,'自機 %04X'%w16(b,0xB030),'カメラ',s16(w16(b,0xF098)),'時計',w16(b,0x804C),*['（%d,%d %s）'%u if u[2]!='0000' else '—' for u in p])
    if t is not None and not any(w16(b,a) for a in S): break
