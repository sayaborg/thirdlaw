# レイノス：1 面目の始めに降るミサイル（$6368）の出た f・横・落ちるまでの f・消えた所と、2・7a 面目の始めの味方が画面を出る f を実機で見る（検証 604 章、試作 640 の照らし）
# 使い方：python3 romtools/scratch/verify/lymeteor.py 状態 [f の数]
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,s32,D
e=emu(); e.load(open(D+sys.argv[1]+'.bin','rb').read()); N=int(sys.argv[2]) if len(sys.argv)>2 else 900
KEY=sys.argv[3] if len(sys.argv)>3 else ''
live={}; al={}; hp0=None; hurt=0; t0=None
for f in range(N):
    e.step([KEY] if KEY and f%30<6 else []); b=mem(e); hp=w16(b,0xB044)
    hp and print('自機 出',f) if hp0==0 else None
    if hp0 is not None and hp<hp0 and hp0<=16: hurt+=hp0-hp; print('  傷',hp0-hp,'f',f)
    hp0=hp
    cx,cy=w16(b,0xF098),w16(b,0xF09C); now=set()
    for a in range(0xACC0,0xB710,0x2C):
        h=w16(b,a)
        if h==0x6368:
            now.add(a); p=(s16(w16(b,a+12)),s16(w16(b,a+8)),round(s32(b,a+0x14),3),round(s32(b,a+0x10),3))
            if a not in live: live[a]=[f,p,p]
            live[a][2]=p
        if 0xB05C<=a<0xB1E8:
            if h and a not in al: al[a]=[f,'%04X'%h,s16(w16(b,a+12)),s16(w16(b,a+8))]; print('味方 出',f,'%04X'%a,al[a][1:])
            if not h and a in al: print('味方 消',f,'%04X'%a,al.pop(a)[0],last[a])
    last={a:(s16(w16(b,a+12)),s16(w16(b,a+8))) for a in range(0xB05C,0xB1E8,0x2C)}
    for a in list(live):
        if a not in now: q=live.pop(a); print('降る物 出',q[0],'横・縦',q[1][:2],'速さ',q[1][2:],'消えた',f,q[2][:2],'縦の速さ',q[2][3])
print('傷の計',hurt,'カメラ',cx,cy)
