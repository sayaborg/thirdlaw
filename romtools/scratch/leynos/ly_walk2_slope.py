"""レイノス 6b：脚で歩く敵・別の種類（$33F0。coverage L20）を坂（地図の x 608〜720）へ向かわせ、坂で跳ぶときの縦の初速を見る。python3 ly_walk2_slope.py 520 2400
自機を右へ（引数 1 のフレームまで）歩かせて、敵を坂のほうへついて来させる。（レイノス解析 36。状態ファイルは assets/original/romdata/states/leynos/。ROM は emu.py の ROM）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from leynos_watch import watch
T=int(sys.argv[1])
R=watch('st_scene6b.bin',frames=int(sys.argv[2]),bot=lambda f,m: ['RIGHT'] if f<T else [])
for o in [o for o in R.objs if any(h in (0x33F0,0x34FE) for _,h in o.hs)]:
    P=o.path
    js=[(P[i][0],round(P[i][1]),round(P[i][2]),round(P[i][4],4)) for i in range(1,len(P)) if P[i][4]<-1 and P[i-1][4]>-0.5]
    print('%X'%o.slot,'f0',o.f0,'処理',['%X'%h for _,h in o.hs][:8],'跳んだ（フレーム, 横, 縦, 縦の初速）',js[:5],'横の範囲',round(min(p[1] for p in P)),round(max(p[1] for p in P)))
    if len(sys.argv)>3:
        for p in P:
            if 880<=p[1]<=960: print('   ',p[0],round(p[1],2),round(p[2],2),'速さ',round(p[3],4),round(p[4],4))
