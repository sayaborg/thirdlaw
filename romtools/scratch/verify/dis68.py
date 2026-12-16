import sys, capstone
R=open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md','rb').read()
md=capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN|capstone.CS_MODE_M68K_000)
a=int(sys.argv[1],16); n=int(sys.argv[2]) if len(sys.argv)>2 else 30
for i,ins in enumerate(md.disasm(R[a:a+400],a)):
    if i>=n: break
    print('%06X  %-28s %s %s'%(ins.address, R[ins.address:ins.address+ins.size].hex(), ins.mnemonic, ins.op_str))
