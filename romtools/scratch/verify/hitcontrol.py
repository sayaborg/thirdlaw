# 「重ねても耐久が減らない」と書いた測り方に、対照（傷があると分かっている物を同じ状態・同じ測り方で重ねる）を付ける（検証 563 章）
#  python3 hitcontrol.py v 状態 重ねる物の処理（16 進）[,対照の処理…] [書く先 player|thing] [f の数]：player は自機を物へ、thing は物を自機へ置く
#  python3 hitcontrol.py l2 状態 番号：物の耐久に 1000 引いた値を書き、戻るかを見る
import sys,struct; sys.path[:0]=['romtools']
if sys.argv[1]=='v':
    from emu import Emu
    e=Emu('v'); W=lambda r,a: struct.unpack_from('<H',r,a)[0]; P=lambda a,v: e.data.memory.assign(0x7E0000+a,'<u2',v&0xffff)
    raw=open('assets/original/romdata/states/'+sys.argv[2]+'.bin','rb').read(); mode=sys.argv[4] if len(sys.argv)>4 else 'thing'; N=int(sys.argv[5]) if len(sys.argv)>5 else 1500
    for h in [int(x,16) for x in sys.argv[3].split(',')]:
        e.load(raw); over=run=0; loss=[]; ph=set(); inv=0
        for f in range(N):
            P(0x14D4,0x100); r=bytes(e.ram()[0x7E0000]); c0=W(r,0x19C2)
            S=[s for s in range(0x600,0x1A00,2) if W(r,s)==h and W(r,s+2) in(0x8283,0x8483,0x8383)]
            if S:
                s=S[0]
                if mode=='player': P(0x14EC,W(r,s+0x22)); P(0x14F0,W(r,s+0x26))
                else: P(s+0x22,W(r,0x14EC)); P(s+0x26,W(r,0x14F0))
                over+=1; inv+=W(r,0x196A)>0
            e.step(['A'] if W(r,0x1B7A) and f%16<3 else []); r=bytes(e.ram()[0x7E0000]); run+=bool(S) and W(r,0x19C2)!=c0; ph.add('%04X'%W(r,0x14CA))
            if S and W(r,0x14D4)<0x100: loss.append((f,0x100-W(r,0x14D4)))
        print(sys.argv[2],'%04X'%h,mode,'重ねた f',over,'うち時計が進んだ f',run,'うち無敵の数えがある f',inv,'減った回数',len(loss),loss[:6],'自機の処理',sorted(ph)[:6])
else:
    from saturn_emu import Sat
    e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[2]+'.st','rb').read()); e.run(1)
    for n in map(int,sys.argv[3].split(',')):
        b=0x06018824+120*n; h=e.peek16(b+0x1C); v=h-1000; e.poke8(b+0x1C,v>>8); e.poke8(b+0x1D,v&255); o=[]
        for f in range(20): e.step([]); o.append(e.peek16(b+0x1C))
        print(sys.argv[2],n,'処理 %04X%04X'%(e.peek16(b+4),e.peek16(b+6)),'始め',h,'書いた',v,'そのあと',o,'＋0C〜0F',[e.peek8(b+i) for i in range(12,16)])
