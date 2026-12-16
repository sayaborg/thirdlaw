# レイノス2 の行ごとの実測（自前）。物体 0..112（120 B、+04 動き、+1C 耐久、+20/+22 位置 1/16 px、自機からの相対）と、
# 敵の弾 113..299（+04＝$06035374/$06035380、+00 記録）を毎 f 読み、選んだ動きの物の列と、弾の生まれを残す。
import sys,collections,math,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824
class Run:
    def __init__(s,state):
        s.e=Sat(); s.e.run(2); s.e.load(open('/home/claude/rom/saturn_save/'+state,'rb').read()); s.e.run(1)
    def mem(s):
        b=bytearray(s.e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
    def go(s,N,keys=lambda f:[],hook=None,god=True,want=None):
        L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]; S=lambda m,a: struct.unpack_from('>h',m,a-0x06000000)[0]
        s.L,s.S=L,S; tr=collections.defaultdict(list); shots=[]; bl={}; s.frames=[]
        for f in range(N):
            if god: s.e.poke8(0x060189A8,700>>8); s.e.poke8(0x060189A9,700&255)
            if hook: hook(s,f)
            s.e.step(keys(f)); m=s.mem(); s.m=m
            cur={}
            for n in range(113):
                a=OT+120*n; mv=L(m,a+4)
                if not (0x060A0000<=mv<0x060B0000): continue
                cur[n]=(mv,S(m,a+0x20)/16,S(m,a+0x22)/16,S(m,a+0x1C),m[a-0x06000000+0x0B] if False else 0)
                if want is None or mv in want: tr[n].append((f,)+cur[n][:1]+(cur[n][1]+cur.get('me',(0,0,0))[1] if False else cur[n][1],)+cur[n][2:])
            for k in range(113,300):
                b=OT+120*k; mv=L(m,b+4)
                if mv not in (0x06035374,0x06035380): bl.pop(k,None); continue
                rec=L(m,b); x,y=S(m,b+0x20)/16,S(m,b+0x22)/16
                if bl.get(k)!=rec:
                    bl[k]=rec; par=min(cur,key=lambda n:(cur[n][1]-x)**2+(cur[n][2]-y)**2) if cur else None
                    shots.append((f,rec,par,cur[par][0] if par is not None else None,x,y))
            for k in range(113,300):
                b=OT+120*k; mv=L(m,b+4)
                if 0x060A0000<=mv<0x060B0000 and (want is None or mv in want): tr[k].append((f,mv,S(m,b+0x20)/16,S(m,b+0x22)/16,S(m,b+0x1C),0))
            P=0x06018960; cur['me']=(0,struct.unpack_from('>i',m,P+0x9C-0x06000000)[0]/16,S(m,P+0xA2)/16,0,0)
            s.frames.append(cur)
        s.tr=tr; s.shots=shots; return s
