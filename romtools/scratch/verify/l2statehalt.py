# レイノス2 の状態ファイルごとに、何も押さずに N f 進めた時、会話で世界が止まっている f を数える（検証 337 章）。止まり＝$06018A58 の上のバイト≠0 かつ下のバイトのビット 0（336.2）
# 使い方：python3 romtools/scratch/verify/l2statehalt.py N 状態 …
import sys,os; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); D='/home/claude/rom/saturn_save/'; N=int(sys.argv[1])
for s in sys.argv[2:]:
    e.load(open(D+s+'.st','rb').read()); h=[]
    for f in range(N):
        w=e.peek16(0x06018A58); h.append(bool(w>>8 and w&1)); e.step([])
    if any(h): print(s,'止まり',sum(h),'/',N,'初めて',h.index(True),'番号',e.peek16(0x06018A58)>>8, flush=True)
    else: print(s,'0',flush=True)
