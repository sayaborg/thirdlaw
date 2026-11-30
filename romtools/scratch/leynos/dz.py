import lu, sys, re
def show(a,b):
    ls=lu.disr(a,b); out=[]; skip=0
    for l in ls:
        if any(k in l for k in ('movem.l','$ffff8004','-(a1)','#$15660, $ffff8000','#$10294')): continue
        out.append(re.sub(r'^00','',l).replace('  ',' '))
    print('\n'.join(out))
if __name__=='__main__': show(int(sys.argv[1],16),int(sys.argv[2],16))
