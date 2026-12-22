# レイノス2：敵を 1 つ出し、難しさ GL ごとに表から入る値と、弾の出た f を測る（検証 332 章）
# 環境変数 DX＝出す所の横（自機から px。戦車だけ）、PAR＝添え値（r2f は 0＝記録 12 を 15 f おき、1＝記録 23 を 4 f おき）
# 使い方：python3 romtools/scratch/verify/l2glshot.py tank|r2f GL [f の数]   （tank＝任務 1 の戦車 $060A4190、r2f＝任務 4 の飛ぶ敵 $060A4190）
import sys,ctypes as C; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; P=OT+360; H=0x060A4190
kind,gl=sys.argv[1],int(sys.argv[2]); N=int(sys.argv[3]) if len(sys.argv)>3 else 1200
st,dx,dy,off=dict(tank=('l2_run_m1_3000.st',int(__import__('os').environ.get('DX','200')),-40,(0,1,2,16,18,19)),r2f=('l2_run_m4_1500.st',300,-150,(0,1,2)))[kind]
e=Sat(); e.run(2); e.load(open(SAVE+st,'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
def low8(a,v): C.memmove(e.L.retro_get_memory_data(2)+((a-0x00200000)^1),bytes([v&255]),1)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v): W16(a,v>>16); W16(a+2,v&65535)
low8(0x002FFC00,gl); r1=0x0601ADF8; pre={n for n in range(200) if H<=L(OT+120*n+4)<H+0x700}   # もういる物は除く
W32(r1+32,0); W32(r1+76,0); W16(r1+68,(0x4000+dx*16)&65535); W16(r1+70,(0x4000+dy*16)&65535); W16(r1+16,int(__import__('os').environ.get('PAR','0'))); W32(r1+40,H); e.step([])
g=None; age={}; sh=[]; seen=set()
for f in range(N):
    low8(0x002FFC00,gl); W16(P+0x1C,700); e.run(1)
    if g is None:
        c=[n for n in range(4,130) if H<=L(OT+120*n+4)<H+0x700 and n not in pre]
        if not c: continue
        g=c[-1]; o=OT+g*120; b=o-36; print(kind,'GL',gl,'物',g,'r10+',{k:e.peek8(b+k) for k in off},'語 +16',e.peek16(b+16),'+18',e.peek16(b+18),'耐久',e.peek16(o+0x1C)); seen={n for n in range(200) if L(OT+120*n+4)==0x0603523C}; continue
    ox,oy=s16(e.peek16(o+0x20)),s16(e.peek16(o+0x22)); now={n for n in range(200) if 0x06035200<=L(OT+120*n+4)<0x06035400}
    for n in now-seen:
        q=OT+120*n
        if abs(s16(e.peek16(q+0x20))-ox)<90*16 and abs(s16(e.peek16(q+0x22))-oy)<90*16: sh.append(f)
    seen=now
runs=[]
for f in sh:
    if runs and f-runs[-1][1]<=40: runs[-1][1]=f; runs[-1][2]+=1
    else: runs.append([f,f,1])
print('弾の数',len(sh),'組（始め・終わり・発数）',runs[:12]); print('間',[b-a for a,b in zip(sh,sh[1:])][:24])
