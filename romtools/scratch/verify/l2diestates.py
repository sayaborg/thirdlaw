# レイノス2：どの状態なら、耐久に負の値を書くと自機がやられるか（検証 563 章）。使い方：python3 l2diestates.py 組の番号 組の数（状態を分けて並べて走らせる）
import sys,os,glob; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); D='/home/claude/rom/saturn_save/'; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
for p in sorted(glob.glob(D+(sys.argv[3] if len(sys.argv)>3 else 'l2_*')+'.st'))[int(sys.argv[1])::int(sys.argv[2])]:
    n=os.path.basename(p)[:-3]
    try: e.load(open(p,'rb').read()); e.run(1)
    except Exception: print('読めない',n); continue
    h0=L(0x06018990); b0=L(0x0601898C); t0=e.peek16(0x060FB7FE); d=None; talk=0   # 体の絵のありか $0601898C が 0 になる（やられて 50 f 後）のを見る
    for f in range(160):   # 任務 5 の重い状態は 2 f に 1 拍なので、やられるまで約 100 f
        e.poke8(0x060189A8,0xFF); e.poke8(0x060189A9,0x9C); e.step([]); talk+=e.peek16(0x06018A58)>0
        if b0 and L(0x0601898C)==0: d=f; break
    print('やられる' if d is not None else 'やられない',n,d,'処理 %08X → %08X'%(h0,L(0x06018990)),'体の絵 %08X'%b0,'終わりの印 %04X → %04X'%(t0,e.peek16(0x060FB7FE)),'会話の f',talk,flush=True)
