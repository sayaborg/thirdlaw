import sys,struct
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
L=lambda b,a:((b&0x7f)<<15)|(a&0x7fff)
b,a,n=int(sys.argv[1],16),int(sys.argv[2],16),int(sys.argv[3])
d=R[L(b,a):L(b,a)+n]; print(' '.join('%02X'%x for x in d))
