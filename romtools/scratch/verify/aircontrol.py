# 自機の宙での左右の軌道修正を測る（ヴァルケン・レイノス・レイノス2）。使い方：python3 romtools/scratch/verify/aircontrol.py v|l|l2 [状態]
# 跳んで宙に出てから、横の入力を替える。宙に出てからの f ごとの横の速さ [px/f] と、横へ動いた px
import sys, os; D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D]
src = open(os.path.join(D, 'airmove.py'), encoding='utf-8').read().split("for h in (1, 8, 40)")[0]; exec(src, globals())   # airmove.py の読み取りと fly を使う
R, L = ['RIGHT'], ['LEFT']
CASES = (('その場→前', [], lambda a: R), ('その場→後', [], lambda a: L), ('歩き→離す', R, lambda a: []), ('歩き→前', R, lambda a: R), ('歩き→逆', R, lambda a: L), ('前 24 f→離す', [], lambda a: R if a < 24 else []), ('前 24 f→逆', [], lambda a: R if a < 24 else L))
if g != 'l': K = 'A' if g == 'v' else 'R2'; CASES += (('ダッシュ→離す', R + [K], lambda a: []), ('ダッシュ→前', R + [K], lambda a: R), ('ダッシュ→前+ダッシュ', R + [K], lambda a: R + [K]), ('ダッシュ→逆', R + [K], lambda a: L))
for boost in (0, 1):   # 0：短く跳ぶ、1：跳ぶボタンを押し続ける（噴いて飛ぶ）
    for nm, pre, inp in CASES:
        o = fly(lambda f, a: (pre if a is None else inp(a)) + ([J] if (f >= 40 and (boost or f < 48)) else []), 170); v = [q[0] for q in o]; x = 0; T = []
        for i, q in enumerate(v):
            x += q
            if i in (0, 3, 7, 11, 15, 23, 31, 39, 47, 63, 79): T.append('%d:%.2f(%.0f)' % (i + 1, q, x))
        print('噴く' if boost else '短く', nm, '宙', len(v), 'f', *T, flush=True)
