# レイノス2 のディスクの 1 番目のトラック（2352 バイトのセクタ）から、ISO9660 のファイルを取り出す（BIOS なしで読む確かめ。検証 285）
# 使い方：python3 l2iso.py <Track 01.bin> <出す先のフォルダ>（出す先はリポジトリの外）
import sys, os, struct
src, dst = sys.argv[1], sys.argv[2]
f = open(src, 'rb')
def sec(n, cnt=1):
    out = b''
    for i in range(cnt):
        f.seek((n + i) * 2352); raw = f.read(2352); out += raw[16:16 + 2048]
    return out
pvd = sec(16); assert pvd[1:6] == b'CD001', pvd[:8]
root = pvd[156:156 + 34]
def walk(rec, path):
    lba, size = struct.unpack_from('<I', rec, 2)[0], struct.unpack_from('<I', rec, 10)[0]
    data = sec(lba, (size + 2047) // 2048)[:size]; i = 0
    while i < len(data):
        L = data[i]
        if L == 0: i = (i // 2048 + 1) * 2048; continue
        r = data[i:i + L]; nl = r[32]; name = r[33:33 + nl]
        if name not in (b'\x00', b'\x01'):
            nm = name.decode('ascii', 'replace').split(';')[0]
            flb, fsz = struct.unpack_from('<I', r, 2)[0], struct.unpack_from('<I', r, 10)[0]
            p = os.path.join(path, nm)
            if r[25] & 2: os.makedirs(p, exist_ok=True); walk(r, p)
            else:
                open(p, 'wb').write(sec(flb, (fsz + 2047) // 2048)[:fsz]); print(flb, fsz, p)
        i += L
print('system id', sec(0)[:16])
walk(root, dst)
