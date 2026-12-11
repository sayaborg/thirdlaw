import struct,sys
def layer(m,k=2,ram=None):
    r=open(ram or '/tmp/l2p/ram0_m%d.bin'%m,'rb').read(); H=0x100000
    P=struct.unpack('>6I',r[H+0x2F968:H+0x2F980]); dims=struct.unpack('>6H',r[H+0x2F9AC:H+0x2F9B8])
    w,h=dims[2*k],dims[2*k+1]; mp=r[P[k]&0xFFFFF:(P[k]&0xFFFFF)+w*h]; base=P[3+k]&0xFFFFF; rows=[]
    for by in range(h):
        for ty in range(32):
            row=[]
            for bx in range(w):
                b=mp[by*w+bx]; o=base+b*0x800+ty*64; row+=list(struct.unpack('>32H',r[o:o+64]))
            rows.append(row)
    return w,h,rows
if __name__=='__main__':
    m=int(sys.argv[1]); w,h,rows=layer(m); print(w,h)
    import collections; print(collections.Counter(v for row in rows for v in row).most_common(40))
    for y in range(int(sys.argv[2]),int(sys.argv[3])): print('%2d '%y+' '.join('%04X'%v if v!=0x8080 else '....' for v in rows[y][int(sys.argv[4]):int(sys.argv[5])]))
