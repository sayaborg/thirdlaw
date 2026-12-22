# ヴァルケン：機体（組 ＋2A＝番地）の耐久を 0 にして、その枠と、出てくる人（組 $83:95E6）を追う（検証 360 章）。
# 使い方：python3 romtools/scratch/verify/vdeath.py 状態 組(16 進) 倒すまでの f 追う f [19D4 に書く値（書かないなら -）] [枠 16 進か -] [倒す時の処理 16 進か -] [touch：出てきた人に自機を重ねる]
import os,sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read())
ST=int(sys.argv[2],16); T0=int(sys.argv[3]); N=int(sys.argv[4]); D4=int(sys.argv[5]) if len(sys.argv)>5 and sys.argv[5]!='-' else None; A=sys.argv+['-']*4; SL=None if A[6]=='-' else int(A[6],16); HD=None if A[7]=='-' else int(A[7],16); TOUCH=A[8]=='touch'
U=lambda r,a:struct.unpack_from('<H',r,a)[0]; S=lambda r,a:struct.unpack_from('<h',r,a)[0]
def put(a,v):
    for i in(0,1): e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255)
slot=t=None; last=None; KEY=os.environ.get('KEY','').split(); EV=int(os.environ.get('EVERY','100'))   # KEY：倒すまで押すボタン、EVERY：位置を書く間
man={}; stuck=0; clk=None
for f in range(T0+(4500 if HD else 900)+N):
    put(0x14D4,0x100)
    if D4 is not None: put(0x19D4,D4)
    e.step(['A'] if stuck%20>10 else KEY if slot is None else []); r=e.ram()[0x7E0000]   # 会話で時計が止まっている間は A で送る
    stuck=stuck+1 if U(r,0x19C2)==clk else 0; clk=U(r,0x19C2)
    if slot is None:
        if f>=T0:
            for s in range(0x1578,0x17F6,0x3A):
                if (SL is None or s==SL) and (HD is None or U(r,s)==HD) and U(r,s) and U(r,s+0x2A)==ST and 40<S(r,s+0x22)<216 and 30<S(r,s+0x26)<200: slot=s; t=f; break
            if slot: print('倒す f',f,hex(slot),'位置',S(r,slot+0x22),S(r,slot+0x26),'耐久',S(r,slot+0xA),'＋0E','%04X'%U(r,slot+0xE),'$19D4',U(r,0x19D4),'時計',U(r,0x19C2)); put(slot+0xA,0)
            elif f>T0+(4450 if HD else 850): print('見つからない'); break
        continue
    k=(U(r,slot),U(r,slot+0x2A))
    if k!=last: print('  ＋%d f'%(f-t),'処理 %04X 組 %04X'%k,'位置',S(r,slot+0x22),S(r,slot+0x26),'耐久',S(r,slot+0xA)); last=k
    for s in range(0x600,0x1A00,2):
        if U(r,s+0x2A)==0x95E6 and U(r,s+2) in(0x8283,0x8483) and U(r,s):
            h=U(r,s); p=man.get(s)
            if p is None or p[0]!=h: print('    人 ＋%d f'%(f-t),hex(s),'処理 %04X'%h,'位置',S(r,s+0x22),S(r,s+0x26),'耐久',S(r,s+0xA))
            if TOUCH: put(0x14EC,S(r,s+0x22)&0xffff); put(0x14F0,S(r,s+0x26)&0xffff); hp0=U(r,0x14D4); hits=globals().setdefault('hits',set()); hits.add((hp0,S(r,s+0xA)))
            man[s]=(h,S(r,s+0x22),S(r,s+0x26),f)
    if (f-t)%EV==EV-1: print('  ＋%d f'%(f-t),'処理 %04X 組 %04X'%k,'位置',S(r,slot+0x22),S(r,slot+0x26),'耐久',S(r,slot+0xA),'＋34',S(r,slot+0x34),'＋12',S(r,slot+0x12),'時計',U(r,0x19C2))
    if f-t>=N: break
for s,m in man.items(): print('  人の最後',hex(s),'＋%d f'%(m[3]-t),'位置',m[1],m[2])
if TOUCH: print('  重ねている間の（自機の耐久, 人の耐久）',sorted(globals().get('hits',[])))
