exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
for i in range(30): e.step([])
prev={}; births=[]; life={}
for f in range(400):
    e.step(['B']); r=HI(e)
    for n in (33,34,35,36,37,38):
        x=S16(W(r,B+n*120+0x20))/16
        if n in prev and x < prev[n]-50: births.append(f)
        prev[n]=x
print(len(births), [b-a for a,b in zip(births,births[1:])])
