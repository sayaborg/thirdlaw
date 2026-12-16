# レイノス2：任務 7 の時間切れ → GAME OVER → 任務の説明（mission-rules-proposal.md 1.4）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
from emu import sheet
e=Sat(); e.load(open('/home/claude/rom/saturn_save/l2_play_m7_9000.st','rb').read())
ims=[]
for f in range(6000):
    e.step()
    if f>=3000 and f%100==0: ims.append(e.img().convert('RGB'))
open('/tmp/work/l2_m7_go.st','wb').write(e.save())
sheet(ims[:30],6,'/tmp/work/l2go.png',0.5)
# --- 続き
# import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
# from saturn_emu import Sat
# from emu import sheet
# e=Sat(); e.load(open('/tmp/work/l2_m7_go.st','rb').read())
# ims=[]
# for f in range(4800):
#     e.step()
#     if f%160==0: ims.append(e.img().convert('RGB'))
# open('/tmp/work/l2_m7_go2.st','wb').write(e.save())
# sheet(ims[:30],6,'/tmp/work/l2go2.png',0.5)
# --- 任務の番号を見る
# import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
# from saturn_emu import Sat
# e=Sat()
# for n in ['/home/claude/rom/saturn_save/l2_play_m7_9000.st','/tmp/work/l2_m7_go.st','/tmp/work/l2_m7_go2.st','/home/claude/rom/saturn_save/l2_m1_play.st','/home/claude/rom/saturn_save/l2_run_m3_3000.st']:
#     e.load(open(n,'rb').read()); e.run(1)
#     print(n.split('/')[-1],'DE10',e.peek8(0x0605DE10),'DB5D',e.peek8(0x0605DB5D),'diff',e.peekL8(0x002FFC00) if True else '')
