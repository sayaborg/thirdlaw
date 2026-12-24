"""検証 586：assets/original のデータの欄の名前のうち、src のどこにも出ない物（取り出したのに使わない値）を並べる。例の値の形も添える（値そのものは出さない）。 python3 datakeys.py"""
import json, subprocess, re, glob, collections
J = json.loads(subprocess.run(['node', '-e', "const D=require('./src/data.js');console.log(JSON.stringify(D))"], capture_output=True, text=True).stdout)
A = re.sub(r'/\*.*?\*/|(?<![:\\])//[^\n]*', '', ''.join(open(p, encoding='utf8').read() for p in glob.glob('src/*.js') + ['src/page.html']), flags=re.S)
at = collections.defaultdict(collections.Counter); ex = {}
def walk(o, p):
    if isinstance(o, list): [walk(v, p + '[]') for v in o]
    elif isinstance(o, dict):
        for k, v in o.items(): kk = '#' if re.fullmatch(r'\d+[a-c]?', k) else k; at[k][p] += (0 if v in ([], {}, None) else 1); ex.setdefault(k, type(v).__name__); walk(v, p + '.' + kk)
walk(J, '')
W = set(re.findall(r'[A-Za-z_$][\w$]*', A))
for k in sorted(at):
    if not re.fullmatch(r'\d+[a-c]?', k) and k not in W: print(k, ex[k], dict(at[k].most_common(3)))
