# レイノス2：会話の台本（$002DC000 ＋ 番号の表 $002DC004）の命令 0〜9（処理の表 $06033868）を、任務ごとに数える（検証 512 章）。使い方：python3 …/l2talkcmds.py
#  命令 5 は 2 つから選んで台本の先を変える（$06033BDC・$06033C40。飛ぶ先は +4・+6 の語）。使う台本があるかを見る。番地と数だけを出す。
import sys, os, gzip, struct, collections
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import saturn_emu as S
def low(st):
    q = S.Sat(); q.load(gzip.open(st).read()); q.step()
    b = q.ram(2); return bytes(b[0xDC000 + (i ^ 1)] for i in range(0x10000))   # 低位側の主記憶（語の中の 2 バイトが入れかわって入っている）
if __name__ == '__main__':
    for st in sys.argv[1:]:
        r = low(st); n = 0; c = collections.Counter(); ends = 0; bad = []
        k, top = 0, len(r)   # 表は、いちばん前の台本の手前まで。使わない番号は、台本の始まりより前を指す
        rows = []
        while 4 + 4 * k < top and k < 128:
            a = struct.unpack('>I', r[4 + 4 * k:8 + 4 * k])[0]
            if a > 0xFFF0 or a < 8: break
            rows.append(a); top = min(top, a); k += 1
        for k, a in enumerate(rows):
            n += 1
            for _ in range(400):
                if a < 0 or a + 8 > len(r): bad.append(k); break
                op = r[a]
                if op > 127: ends += 1; break
                c[op] += 1
                if op > 9: bad.append(k); break
                a += 8 if op in (3, 5) else 4
        print(os.path.basename(st), '台本', n, '終わりまで読めた', ends, '命令', dict(sorted(c.items())), 'おかしい', bad)
