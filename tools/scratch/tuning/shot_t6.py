import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width':1500,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/as/mech_tuner_v6.html'); await pg.wait_for_timeout(500); ims=[]
        for a in (0,45,90):
            await pg.evaluate("a=>{const s=document.getElementById('s_aim'); s.value=a; s.dispatchEvent(new Event('input'))}",a); await pg.wait_for_timeout(150)
            el = await pg.query_selector('#c_asm'); await el.screenshot(path='/tmp/a.png'); ims.append(Image.open('/tmp/a.png').crop((80,70,470,330)).copy())
        print(errs); await b.close()
    S=Image.new('RGB',(390*3,260))
    for i,im in enumerate(ims): S.paste(im,(i*390,0))
    S.save('/tmp/asm3.png')
asyncio.run(main())
