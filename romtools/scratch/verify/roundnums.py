# 検証 591：src/ の小数のうち、1/256 の倍数でない物を、行の前後と一緒に並べる（原作の速さ・加速は 1/65536 刻みで、多くは 1/256 の倍数。外れる小数は、丸めた値か測りからの値の候補）。
#  使い方：python3 roundnums.py ファイル…   注（// と /* */）の中は除く
import re, sys
for p in sys.argv[1:]:
    for n, l in enumerate(open(p, encoding='utf8'), 1):
        c = re.sub(r"/\*.*?\*/", '', l); c = re.sub(r"(?<!:)//.*", '', c)
        for q in re.finditer(r"(?<![\w.$#])(-?\d*\.\d+)(?![\w.])(\s*[/*]\s*[\d.]+)?", c):
            v = abs(float(q[1]))
            if q[2] or abs(v * 256 - round(v * 256)) < 1e-6 or v in (0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9): continue
            print(f'{p.split("/")[-1]}:{n}', q[1], '…' + c[max(0, q.start() - 45):q.end() + 18].strip())
