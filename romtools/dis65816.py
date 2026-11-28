# 65816 逆アセンブラ（M/X フラグは REP/SEP を追って推定）
OPS={}
def _t(s):
    for line in s.strip().split('\n'):
        p=line.split()
        OPS[int(p[0],16)]=(p[1],p[2])
# モード: imp, immM (Aの幅), immX (X/Yの幅), imm8, dp, dpx, dpy, abs, absx, absy, long, longx, ind(dp), indx, indy, indl, indly, sr, sry, rel, rell, absind, absxind, absindl, mv
_t("""
00 BRK imm8
01 ORA indx
02 COP imm8
03 ORA sr
04 TSB dp
05 ORA dp
06 ASL dp
07 ORA indl
08 PHP imp
09 ORA immM
0A ASL imp
0B PHD imp
0C TSB abs
0D ORA abs
0E ASL abs
0F ORA long
10 BPL rel
11 ORA indy
12 ORA ind
13 ORA sry
14 TRB dp
15 ORA dpx
16 ASL dpx
17 ORA indly
18 CLC imp
19 ORA absy
1A INC imp
1B TCS imp
1C TRB abs
1D ORA absx
1E ASL absx
1F ORA longx
20 JSR abs
21 AND indx
22 JSL long
23 AND sr
24 BIT dp
25 AND dp
26 ROL dp
27 AND indl
28 PLP imp
29 AND immM
2A ROL imp
2B PLD imp
2C BIT abs
2D AND abs
2E ROL abs
2F AND long
30 BMI rel
31 AND indy
32 AND ind
33 AND sry
34 BIT dpx
35 AND dpx
36 ROL dpx
37 AND indly
38 SEC imp
39 AND absy
3A DEC imp
3B TSC imp
3C BIT absx
3D AND absx
3E ROL absx
3F AND longx
40 RTI imp
41 EOR indx
42 WDM imm8
43 EOR sr
44 MVP mv
45 EOR dp
46 LSR dp
47 EOR indl
48 PHA imp
49 EOR immM
4A LSR imp
4B PHK imp
4C JMP abs
4D EOR abs
4E LSR abs
4F EOR long
50 BVC rel
51 EOR indy
52 EOR ind
53 EOR sry
54 MVN mv
55 EOR dpx
56 LSR dpx
57 EOR indly
58 CLI imp
59 EOR absy
5A PHY imp
5B TCD imp
5C JML long
5D EOR absx
5E LSR absx
5F EOR longx
60 RTS imp
61 ADC indx
62 PER rell
63 ADC sr
64 STZ dp
65 ADC dp
66 ROR dp
67 ADC indl
68 PLA imp
69 ADC immM
6A ROR imp
6B RTL imp
6C JMP absind
6D ADC abs
6E ROR abs
6F ADC long
70 BVS rel
71 ADC indy
72 ADC ind
73 ADC sry
74 STZ dpx
75 ADC dpx
76 ROR dpx
77 ADC indly
78 SEI imp
79 ADC absy
7A PLY imp
7B TDC imp
7C JMP absxind
7D ADC absx
7E ROR absx
7F ADC longx
80 BRA rel
81 STA indx
82 BRL rell
83 STA sr
84 STY dp
85 STA dp
86 STX dp
87 STA indl
88 DEY imp
89 BIT immM
8A TXA imp
8B PHB imp
8C STY abs
8D STA abs
8E STX abs
8F STA long
90 BCC rel
91 STA indy
92 STA ind
93 STA sry
94 STY dpx
95 STA dpx
96 STX dpy
97 STA indly
98 TYA imp
99 STA absy
9A TXS imp
9B TXY imp
9C STZ abs
9D STA absx
9E STZ absx
9F STA longx
A0 LDY immX
A1 LDA indx
A2 LDX immX
A3 LDA sr
A4 LDY dp
A5 LDA dp
A6 LDX dp
A7 LDA indl
A8 TAY imp
A9 LDA immM
AA TAX imp
AB PLB imp
AC LDY abs
AD LDA abs
AE LDX abs
AF LDA long
B0 BCS rel
B1 LDA indy
B2 LDA ind
B3 LDA sry
B4 LDY dpx
B5 LDA dpx
B6 LDX dpy
B7 LDA indly
B8 CLV imp
B9 LDA absy
BA TSX imp
BB TYX imp
BC LDY absx
BD LDA absx
BE LDX absy
BF LDA longx
C0 CPY immX
C1 CMP indx
C2 REP imm8
C3 CMP sr
C4 CPY dp
C5 CMP dp
C6 DEC dp
C7 CMP indl
C8 INY imp
C9 CMP immM
CA DEX imp
CB WAI imp
CC CPY abs
CD CMP abs
CE DEC abs
CF CMP long
D0 BNE rel
D1 CMP indy
D2 CMP ind
D3 CMP sry
D4 PEI dp
D5 CMP dpx
D6 DEC dpx
D7 CMP indly
D8 CLD imp
D9 CMP absy
DA PHX imp
DB STP imp
DC JML absindl
DD CMP absx
DE DEC absx
DF CMP longx
E0 CPX immX
E1 SBC indx
E2 SEP imm8
E3 SBC sr
E4 CPX dp
E5 SBC dp
E6 INC dp
E7 SBC indl
E8 INX imp
E9 SBC immM
EA NOP imp
EB XBA imp
EC CPX abs
ED SBC abs
EE INC abs
EF SBC long
F0 BEQ rel
F1 SBC indy
F2 SBC ind
F3 SBC sry
F4 PEA abs
F5 SBC dpx
F6 INC dpx
F7 SBC indly
F8 SED imp
F9 SBC absy
FA PLX imp
FB XCE imp
FC JSR absxind
FD SBC absx
FE INC absx
FF SBC longx
""")
LEN={'imp':0,'imm8':1,'dp':1,'dpx':1,'dpy':1,'abs':2,'absx':2,'absy':2,'long':3,'longx':3,'ind':1,'indx':1,'indy':1,'indl':1,'indly':1,'sr':1,'sry':1,'rel':1,'rell':2,'absind':2,'absxind':2,'absindl':2,'mv':2}
def lorom(bank,addr): return ((bank&0x7f)<<15)|(addr&0x7fff)
def dis1(rom,bank,pc,m8,x8):
    o=lorom(bank,pc); op=rom[o]; mn,mode=OPS[op]
    n=LEN.get(mode); 
    if mode=='immM': n=1 if m8 else 2
    if mode=='immX': n=1 if x8 else 2
    b=rom[o+1:o+1+n]; v=int.from_bytes(b,'little') if n else 0
    f={'imp':'','imm8':f'#${v:02X}','immM':f'#${v:0{2*n}X}','immX':f'#${v:0{2*n}X}','dp':f'${v:02X}','dpx':f'${v:02X},X','dpy':f'${v:02X},Y','abs':f'${v:04X}','absx':f'${v:04X},X','absy':f'${v:04X},Y',
       'long':f'${v:06X}','longx':f'${v:06X},X','ind':f'(${v:02X})','indx':f'(${v:02X},X)','indy':f'(${v:02X}),Y','indl':f'[${v:02X}]','indly':f'[${v:02X}],Y','sr':f'${v:02X},S','sry':f'(${v:02X},S),Y',
       'absind':f'(${v:04X})','absxind':f'(${v:04X},X)','absindl':f'[${v:04X}]','mv':f'${v>>8:02X},${v&255:02X}'}
    if mode=='rel': t=(pc+2+(v-256 if v>=128 else v))&0xffff; s=f'${t:04X}'
    elif mode=='rell': t=(pc+3+(v-65536 if v>=32768 else v))&0xffff; s=f'${t:04X}'
    else: s=f[mode]
    if mn=='REP': m8,x8=(m8 and not v&0x20),(x8 and not v&0x10)
    if mn=='SEP': m8,x8=(m8 or bool(v&0x20)),(x8 or bool(v&0x10))
    return dict(pc=pc,op=op,mn=mn,mode=mode,v=v,n=1+n,text=f'{mn} {s}'.strip(),m8=m8,x8=x8)
def dis(rom,bank,pc,count=60,m8=False,x8=False,stop=True):
    out=[]
    for _ in range(count):
        d=dis1(rom,bank,pc,m8,x8); out.append(f'{bank:02X}:{pc:04X}  {d["text"]}'); m8,x8=d['m8'],d['x8']; pc+=d['n']
        if stop and d['mn'] in ('RTS','RTL','RTI','JMP','JML','BRA','BRL'): break
    return out
if __name__=='__main__':
    import sys
    rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
    b,a=int(sys.argv[1],16),int(sys.argv[2],16); n=int(sys.argv[3]) if len(sys.argv)>3 else 60
    print('\n'.join(dis(rom,b,a,n,m8='m8' in sys.argv,x8='x8' in sys.argv,stop='go' not in sys.argv)))
