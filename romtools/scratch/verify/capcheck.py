# 道具の「打ち切り」に届いたかを見る（検証 537 章）。使い方：python3 capcheck.py 道具.py [引数 …]
#  道具の写しを頭の中で作り、for … in range(定数) が break せずに回り切った所と、while … < 定数 が定数に届いて終わった所を数えて、最後に stderr へ出す。道具そのものは変えない。
import ast, sys, os, atexit, collections
p = sys.argv[1]; src = open(p).read(); T = ast.parse(src); HIT = collections.Counter(); ALL = collections.Counter()
def note(ln, hit): ALL[ln] += 1; HIT[ln] += bool(hit)
call = lambda ln, hit: ast.Expr(ast.Call(ast.Name('_cap', ast.Load()), [ast.Constant(ln), hit], []))
class V(ast.NodeTransformer):
    def visit_For(s, n):
        s.generic_visit(n)
        if isinstance(n.iter, ast.Call) and getattr(n.iter.func, 'id', '') == 'range' and all(isinstance(a, ast.Constant) for a in n.iter.args) and any(isinstance(x, (ast.Break, ast.Return)) for x in ast.walk(n)) and not n.orelse:
            f = f'_f{n.lineno}'; n.orelse = [call(n.lineno, ast.Constant(1))]; return [call(n.lineno, ast.Constant(0)), n]
        return n
    def visit_While(s, n):
        s.generic_visit(n)
        cs = [x for x in ast.walk(n.test) if isinstance(x, ast.Compare) and len(x.ops) == 1 and isinstance(x.ops[0], (ast.Lt, ast.LtE)) and isinstance(x.comparators[0], ast.Constant)]
        if isinstance(n.test, ast.BoolOp) and isinstance(n.test.op, ast.And):
            cs = [c for c in cs if c in n.test.values]
            if cs and not n.orelse:
                n.orelse = [call(n.lineno, ast.UnaryOp(ast.Not(), c)) for c in cs]
        return n
T = ast.fix_missing_locations(V().visit(T)); L = src.split('\n')
@atexit.register
def out():
    for ln in sorted(ALL): print('限り %s:%d 通った %d 届いた %d | %s' % (os.path.basename(p), ln, ALL[ln], HIT[ln], L[ln - 1].strip()[:110]), file=sys.stderr)
sys.argv = sys.argv[1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(p)))
exec(compile(T, p, 'exec'), {'__name__': '__main__', '__file__': os.path.abspath(p), '_cap': note})
