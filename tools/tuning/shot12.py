import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1400,'height':1000}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///tmp/suit_view.html'); await pg.click('#start'); await pg.wait_for_timeout(500)
        print(await pg.evaluate("(()=>{const w=__w(); const s=w.enemies.filter(e=>e.type==='walker'); const e=s[0]; w.m.x=e.x-9; w.m.y=e.y+6; w.m.vx=0; w.m.vy=0; w.m.feet.forEach(f=>{f.x=w.m.x;f.y=e.y+1;f.st='AIR';f.phi=0;f.om=0}); w.m.hp=1e6; return [s.length,e.x,e.y,w.m.x,w.m.y]})()"))
        cv = await pg.query_selector('#cv'); bb = await cv.bounding_box(); ims=[]
        for t in (250,350,350,350):
            await pg.wait_for_timeout(t); await pg.screenshot(path='r.png', clip=bb); ims.append(Image.open('r.png').copy())
            print(await pg.evaluate("(()=>{const w=__w(); const e=w.enemies.filter(e=>e.type==='walker')[0]; return [w.m.x,w.m.y,e.w&&e.w.m.x,e.w&&e.w.m.y,e.hp]})()"))
        await pg.keyboard.press('KeyJ'); await pg.wait_for_timeout(300); await pg.screenshot(path='r.png', clip=bb); ims.append(Image.open('r.png').copy())
        print(errs, ims[0].size); await b.close()
    for i,im in enumerate(ims): im.save('/tmp/sv%d.png'%i)
asyncio.run(main())
