# 検証 295：ふつうの敵（置き場の表から出る物）と、敵を出す物の子が、物の表のどの枠に入るか（実。試作 l2scene 647 行の【未】「ふつうの敵の枠」）
#  状態ごとに f 数進め（自機は 120 f ごとに左右へ歩き、耐久を保つ）、枠 4〜199 に新しく入った物の処理（＋4。$060A 台＝任務の物だけ）ごとに、入った枠の番号を集める
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
    prev={n:L(OT+120*n+4) for n in range(4,200)}; slots=collections.defaultdict(set); first={}
    for n,h in prev.items():
        if (h>>16)==0x060A: slots['%08X'%h].add(n)
    for f in range(int(sys.argv[1])):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['LEFT'] if (f//120)%2 else ['RIGHT'])
        for n in range(4,200):
            h=L(OT+120*n+4)
            if h!=prev[n] and prev[n]==0 and (h>>16)==0x060A: slots['%08X'%h].add(n)
            prev[n]=h
    print('==',st,'任務',e.peekL8(0x002FFC19)+1)
    for k in sorted(slots): v=sorted(slots[k]); print(' ',k,'枠',v[0],'〜',v[-1],'（%d 種）'%len(v) if len(v)>1 else '')
# 2 回目（環境変数 ORDER=1）：枠 81〜112 に物が入った f に、その直前の空き枠のいちばん小さい番号・大きい番号と、入った番号を比べる（空きのどちらの端から使うか）
