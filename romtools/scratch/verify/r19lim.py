"""レイノス2 任務 6 の 68 機（$060A66C4）の副種類の表 $0603A2D0（1 行 32 バイト、語 16 個）を主記憶の写しから並べる。
語 4・5 が砲の向きの下限・上限（r9＋14・＋16。$060A688E が $060332C4 で収める）。python3 r19lim.py /tmp/l2m6.bin（検証 178 章）"""
import sys,struct
d=open(sys.argv[1],'rb').read(); o=0x3A2D0; s=lambda v:v-65536 if v>=32768 else v
for k in range(17): print(k,[s(struct.unpack('>H',d[o+32*k+2*i:o+32*k+2*i+2])[0]) for i in range(16)])
