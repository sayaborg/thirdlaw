# 出す処理（スポーナ）が物体の枠に書く 44 バイトを、命令の並びから読み取る
import sys, os
R=open(os.environ.get('LEYNOS_ROM','/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'),'rb').read()
def rec(a):
    # 最初の move.w #imm,(a0)+ を探す
    i=a; end=a+80
    while i<end and R[i:i+2]!=b'\x30\xfc': i+=2
    if i>=end: return None
    out=[]; pos=0
    while pos<0x2C and i<a+200:
        op=R[i:i+2]
        if op==b'\x30\xfc': out.append((pos,2,'%04X'%int.from_bytes(R[i+2:i+4],'big'))); pos+=2; i+=4
        elif op==b'\x20\xfc': out.append((pos,4,'%08X'%int.from_bytes(R[i+2:i+6],'big'))); pos+=4; i+=6
        elif op==b'\x10\xfc': out.append((pos,1,'%02X'%R[i+3])); pos+=1; i+=4
        elif op==b'\x10\xf8': out.append((pos,1,'[$%04X]'%int.from_bytes(R[i+2:i+4],'big'))); pos+=1; i+=4
        elif op==b'\x42\x58': out.append((pos,2,'0')); pos+=2; i+=2
        elif op==b'\x42\x98': out.append((pos,4,'0')); pos+=4; i+=2
        elif op==b'\x42\x18': out.append((pos,1,'0')); pos+=1; i+=2
        elif op[0]==0x30 and op[1] in (0xC0,0xC1,0xC2,0xC3): out.append((pos,2,'d%d'%(op[1]-0xC0))); pos+=2; i+=2
        elif op[0]==0x20 and op[1] in (0xC0,0xC1,0xC2,0xC3): out.append((pos,4,'d%d'%(op[1]-0xC0))); pos+=4; i+=2
        elif op==b'\x30\xee' or op==b'\x30\xe8': out.append((pos,2,'(a6+%X)'%int.from_bytes(R[i+2:i+4],'big'))); pos+=2; i+=4
        else: break
    f={p:v for p,n,v in out}
    return f
if __name__=='__main__':
    for s in sys.argv[1:]:
        a=int(s,16); f=rec(a)
        if not f: print('%04X ?'%a); continue
        g=lambda k:f.get(k,'-')
        print('%04X 処理 %s 絵 %s/%s y %s x %s 箱 %s 耐久 %s 操縦 %s +16:%s,%s 得点 %s +1C %s vx %s vy %s'%(a,g(0),g(2),g(4),g(8),g(0xC),g(0x10),g(0x14),g(0x15),g(0x16),g(0x17),g(0x18),g(0x1C),g(0x1E),g(0x22)))
