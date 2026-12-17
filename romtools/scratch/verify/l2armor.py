# レイノス2：物体 1〜112 の装甲の番号（物体 ＋1E＝r11＋22。傷の処理 $06033088 が表 $06039470 の行に使う）を、動き（＋04）ごとに状態ファイルを渡って数える
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); C=collections.defaultdict(collections.Counter)
for st in sys.argv[1:]:
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
    b=bytearray(e.ram()[0x100000:0x140000]); b[0::2],b[1::2]=b[1::2],b[0::2]
    for k in range(1,113):
        a=OT+120*k-0x06000000; mv=struct.unpack_from('>I',b,a+4)[0]
        if 0x060A0000<=mv<0x060B0000: C[mv][struct.unpack_from('>h',b,a+0x1E)[0]]+=1
for mv in sorted(C): print('%08X'%mv,dict(C[mv]))
