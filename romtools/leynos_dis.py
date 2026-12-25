# レイノス（MD、68000）の逆アセンブル。使い方：python3 leynos_dis.py <番地（16 進）> <命令の数>。ROM の場所は LEYNOS_ROM で指定する（ROM はリポジトリに入れない）。capstone が要る
import os,sys,capstone
R=open(os.environ.get('LEYNOS_ROM', '/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'),'rb').read()
md=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_M68K_000)
a=int(sys.argv[1],16); n=int(sys.argv[2])
for i in md.disasm(R[a:a+n*6],a):
    print('%05X %s %s'%(i.address,i.mnemonic,i.op_str)); n-=1
    if n<=0: break
