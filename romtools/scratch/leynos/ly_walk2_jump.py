"""レイノス：脚で歩く敵・別の種類（$33F0／$34FE／$3594。coverage L20）が跳ぶときの縦の初速を実機で見る。python3 ly_walk2_jump.py st_scene6b.bin 3000
（レイノス解析 36。状態ファイルは assets/original/romdata/states/leynos/。ROM は emu.py の ROM）"""
import sys, os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from leynos_watch import watch
from collections import Counter
from leynos_stages import w16
def scan(e,m,f):
    if f%80: return
    for a in range(0xB3A0,0xB558,0x2C):
        if w16(m,a) in (0x33F0,0x34FE,0x3594):
            x=16+((f//80)*12+(a-0xB3A0)//0x2C*150)%288
            for o,v in ((0xC,x),(8,40)):
                e.data.memory.assign(0xFF0000+a+o,'|u1',(v>>8)&255); e.data.memory.assign(0xFF0000+a+o+1,'|u1',v&255)
R=watch(sys.argv[1],frames=int(sys.argv[2]),hook=scan if len(sys.argv)>3 else None)
fam=[o for o in R.objs if any(h in (0x33F0,0x34FE,0x3594) for _,h in o.hs)]
print('物',len(fam))
for o in fam[:12]:
    vys=[round(p[4],4) for p in o.path]
    jumps=[(o.path[i][0],vys[i]) for i in range(1,len(vys)) if vys[i]<-1 and vys[i-1]>=-0.01]
    print(' 枠 %X'%o.slot,'処理',['%X'%h for _,h in o.hs][:6],'耐',o.hp0,'跳んだ（フレーム, 縦の初速）',jumps[:6],'縦の速さの最小',min(vys) if vys else None)
# 引数 3 に 'scan' を付けると：80 フレームごとに、物を画面の横 16〜304 の所（12 px きざみ）の上（縦 40）へ運び、落ちて歩くあいだに坂に当たって跳ぶかを見る
