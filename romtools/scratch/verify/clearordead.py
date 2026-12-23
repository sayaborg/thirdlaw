# 3 作品：クリアが決まったあとにやられる・やられたあとにクリアが決まる時、どちらになるか（検証 413 章）
# 使い方：python3 romtools/scratch/verify/clearordead.py v|l|l2 状態 [クリアの f:やられる f …]（'-' は起こさない）
#   v：クリア＝$01FE に 256・$14D2 に $8026（$80:9C63 と同じ）、やられる＝耐久 $14D4 を 0。場面の番号 $19D0・終わりの印 $0202・面の経過が戻る f を見る
#   l2：クリア＝最後の敵の印 $0602F9D0 に 1、やられる＝耐久の写し $060189A8 を毎 f −1（負でないとやられない。$0602741A）。会話は A で送る。終わりの印 $060FB7FE（128＝成功、8・16・4＝負け）と段階 $0601FDB8 を見る
#   l：クリア＝成功の旗 $B750 に 1、やられる＝耐久 $B044（1 バイト）を 255。主の処理 $8000 が変わる f と先を見る
import sys,struct; sys.path[:0]=['romtools']
g,st=sys.argv[1:3]; T=[tuple(None if x=='-' else int(x) for x in a.split(':')) for a in sys.argv[3:] or ['0:-','-:0','0:0','0:30','0:60','30:0','60:0']]
if g=='v':
    from emu import Emu
    e=Emu('v'); raw=open('assets/original/romdata/states/'+st+'.bin','rb').read()
    W=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v&65535)
    r=lambda a:struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]
    clear=lambda:(W(0x1FE,256),W(0x14D2,0x8026)); die=lambda:W(0x14D4,0); hold=lambda:W(0x14D4,256)
    see=lambda:('場面 %d'%r(0x19D0),'終わりの印 %04X'%r(0x202),'自機の処理 %04X'%r(0x14CA),'耐久 %d'%r(0x14D4)); key=lambda s:s[:3]
elif g=='l2':
    sys.path[:0]=['romtools/scratch/verify']; import l2energy as G   # 耐久 gbr＋164 は内蔵の記憶なので、写し $060189A8 に書く
    e=G.e; raw=open('/home/claude/rom/saturn_save/'+st+'.st','rb').read()
    def W(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
    clear=lambda:e.poke8(0x0602F9D0,1); die=lambda:W(0x060189A8,0xFFFF); hold=lambda:W(0x060189A8,700)
    see=lambda:('面の終わりの印 %d'%e.peek8(0x0602F9D0),'終わりの印 %02X'%e.peek8(0x060FB7FE),'会話 %04X'%e.peek16(0x06018A58),'自機の処理 %04X%04X'%(e.peek16(0x06018964),e.peek16(0x06018966)),'耐久 %d'%e.peek16(0x060189A8),'段階 %04X%04X'%(e.peek16(0x0601FDB8),e.peek16(0x0601FDBA)))
    key=lambda s:s[:3]+s[5:]
else:
    from leynos_watch import emu,mem,w16,D
    e=emu(); raw=open(D+st+'.bin','rb').read()
    A=lambda a,t,v:e.data.memory.assign(0xFF0000+a,t,v)
    clear=lambda:A(0xB750,'>u2',1); die=lambda:A(0xB044,'|u1',255); hold=lambda:A(0xB044,'|u1',16)
    def see():
        b=mem(e); return ('主 %04X%04X'%(w16(b,0x8000),w16(b,0x8002)),'自機の処理 %04X'%w16(b,0xB030),'数え %d'%w16(b,0xB74E),'耐久 %d'%b[0xB044])
    key=lambda s:s[:2]
for c,d in T:
    e.load(raw); e.run(5); pv=None; n=0; print(st,'クリア',c,'やられる',d)
    for f in range(1500 if g=='l2' else 700):
        if c==f: clear()
        if d==f or (g=='l2' and d is not None and f>d): die()
        elif d is None or f<d: hold()
        e.step(['A'] if g=='l2' and f%40<2 else []); s=see(); k=key(s)
        if k!=pv: print('   f',f,*s); n+=1; pv=k
        if n>(24 if g=='l2' else 9): break
