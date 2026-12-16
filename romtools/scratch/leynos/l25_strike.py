"""レイノス 6c の最後の番人（$3620 系、coverage L25）：近づいたときの打撃（$3AFA）が、いつ・何回当たるか。python3 l25_strike.py 3000
leynos_verify.py の L25 と同じ置き方（部屋の印 $8086 を立て、番人を画面の (250, 96) へ運び、自機は左右へ歩く）。毎フレーム番人の処理・数え $B726〜$B72C と自機の耐久力（$B044）を記す。（レイノス解析 36）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from leynos_watch import watch, bring, chain
from leynos_stages import w16
log=[]
def flag(addr,v):
    def hk(e,m,f): e.data.memory.assign(0xFF0000+addr,'|u1',v>>8); e.data.memory.assign(0xFF0000+addr+1,'|u1',v&255)
    return hk
def rec(e,m,f):
    for a in range(0xB3A0,0xB558,0x2C):
        if 0x3620<=w16(m,a)<=0x3BB6:
            log.append((f,w16(m,a),[w16(m,x) for x in (0xB726,0xB728,0xB72A,0xB72C)],int(m[0xB044]),w16(m,0xB030)))
            if m[0xB044]<8 or m[0xB044]>127: e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
            return
R=watch('st_scene6c.bin',frames=int(sys.argv[1]),bot=lambda f,m: ['RIGHT'] if f%400<200 else ['LEFT'],hold=False,hook=chain(flag(0x8086,1),bring(0x3620,250,96),rec))
last=None; t0=0
for i,(f,h,c,hp,ph) in enumerate(log):
    if h!=last: print(f,'番人 %X'%h,'前の長さ',f-t0,'数え',c); last=h; t0=f
    if i and hp<log[i-1][3]: print('   ',f,'自機の耐久力 −%d'%(log[i-1][3]-hp),'番人 %X'%h,'数え',c,'自機の処理 %X'%ph)
