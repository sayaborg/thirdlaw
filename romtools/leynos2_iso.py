# レイノス2（SS）のディスクからファイルを取り出す。出力先はリポジトリの外（この作業フォルダ）。
import struct, os, sys
SRC = os.environ.get('LEYNOS2_TRACK1', '/home/claude/rom/leynos2/Assault Suit Leynos 2 (Japan) (Track 01).bin')
f = open(SRC, 'rb')
def sec(n): f.seek(n * 2352 + 16); return f.read(2048)
def walk(lba, size, path=''):
    data = b''.join(sec(lba + i) for i in range((size + 2047) // 2048)); i = 0
    while i < len(data):
        L = data[i]
        if L == 0: i = (i // 2048 + 1) * 2048; continue
        r = data[i:i + L]; l2 = struct.unpack('<I', r[2:6])[0]; s2 = struct.unpack('<I', r[10:14])[0]; nm = r[33:33 + r[32]]
        if nm not in (b'\x00', b'\x01'):
            n = nm.decode('ascii').split(';')[0]
            if r[25] & 2: yield from walk(l2, s2, path + n + '/')
            else: yield path + n, l2, s2
        i += L
def read(lba, size): return b''.join(sec(lba + i) for i in range((size + 2047) // 2048))[:size]
if __name__ == '__main__':
    pvd = sec(16); root = pvd[156:190]
    for p, l, s in walk(struct.unpack('<I', root[2:6])[0], struct.unpack('<I', root[10:14])[0]):
        if any(p.endswith(x) for x in sys.argv[1:]) or not sys.argv[1:] and not p.endswith('.CPK'):
            os.makedirs(os.path.dirname('disc/' + p) or 'disc', exist_ok=True); open('disc/' + p, 'wb').write(read(l, s))
    open('disc/IP.BIN', 'wb').write(b''.join(sec(i) for i in range(16)))
