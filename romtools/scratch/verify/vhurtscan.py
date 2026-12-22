# ヴァルケン：自機の耐久 $14D4 と、相手の物の ＋0A を書く命令を ROM から全部拾う（検証 340 章）
import struct
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
def adr(i): return '%02X:%04X'%(0x80|i>>15,0x8000|i&0x7fff)
# $14D4 を書く・減らす命令
for i in range(len(R)-3):
    if R[i+1:i+3]==b'\xd4\x14' and R[i] in(0x8D,0xED,0xCE,0x9C): print(adr(i),hex(R[i]),R[i-8:i+3].hex())
print('--- $000A,X')
for i in range(len(R)-3):
    b=0x80|i>>15
    if R[i:i+3]==b'\x9d\x0a\x00' and b in(0x82,0x84,0x80): print(adr(i),R[i-12:i+3].hex())
