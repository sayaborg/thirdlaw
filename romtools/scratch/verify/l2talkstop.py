# レイノス2：会話の印 $06018A58（上のバイト＝会話の番号、下のバイト＝状態）の値ごとに、世界の何が動くかを数える（検証 336 章）
# 使い方：python3 romtools/scratch/verify/l2talkstop.py 状態 [f] [送るまでの f]   右を押しつづけ、下のバイトのビット 0 が立って [送るまで] たったら START で送る
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import l2energy as G
e=G.e; OT=0x06018824; P=OT+360; e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1]+'.st','rb').read()); F=int(sys.argv[2]) if len(sys.argv)>2 else 900; Z=int(sys.argv[3]) if len(sys.argv)>3 else 60
KEY=sys.argv[4].split('+') if len(sys.argv)>4 else ['RIGHT']
L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
O=[3,7,9,12,18]+list(range(81,130))   # 自機・味方・敵の枠
snap=lambda:(tuple(tuple(e.peek16(OT+120*i+a) for a in(4,6,10,14,32,34)) for i in O),e.peekL16(0x2FFC4C)<<16|e.peekL16(0x2FFC4E),L(0x0602F954),L(0x0602F958))
pv=None; seg=None; frz=0
def out(f):
    if seg and f-seg['f']>0: print('  f',seg['f'],'長さ',f-seg['f'],{k:v for k,v in seg.items() if k!='f'})
print(sys.argv[1])
for f in range(F):
    w=e.peek16(0x06018A58); frz=frz+1 if w&1 else 0
    e.step(['START'] if frz>Z and f%20<8 else KEY); q=snap()
    if seg is None or seg['印']!='%04X'%w: out(f); seg={'f':f,'印':'%04X'%w,'物が動いた f':0,'時計':0,'中心':0,'処理':'%X'%L(P+4)}
    if pv: seg['物が動いた f']+=q[0]!=pv[0]; seg['時計']+=q[1]!=pv[1]; seg['中心']+=q[2:]!=pv[2:]
    pv=q
out(F)
