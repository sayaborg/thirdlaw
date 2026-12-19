"""検証 271〜：エミュレータを使わずに、レイノス2 の状態ファイル（.st か .st.gz）から主記憶の高位側 1 MB（$06000000〜）を取り出す。
mednafen の状態の節 WorkRAMH（2 バイトごとに入れかわっている）を大きいエンディアンに直して書く。
  python3 romtools/scratch/verify/l2stram.py <状態> <出力>      例：l2_begin_m4.st.gz /tmp/l2m4.bin
出力は romtools/sh2dis.py に番地 06000000 で渡せる（任務ごとのプログラムは $060A0000〜に読みこまれている）。"""
import sys, gzip, struct, numpy as np
def ramh(b):
    n = b'WorkRAMH'; i = b.find(bytes([len(n)]) + n); L = struct.unpack('<I', b[i + 1 + len(n):i + 5 + len(n)])[0]
    return np.frombuffer(b[i + 5 + len(n):i + 5 + len(n) + L], '<u2').byteswap().tobytes()
if __name__ == '__main__':
    p = sys.argv[1]; b = gzip.open(p).read() if p.endswith('.gz') else open(p, 'rb').read()
    r = ramh(b); open(sys.argv[2], 'wb').write(r); print(sys.argv[2], len(r))
