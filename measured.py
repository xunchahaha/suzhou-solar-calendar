from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pp:
 b=pp.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--force-high-performance-gpu'])
 page=b.new_page(viewport={'width':1920,'height':1080},offline=True)
 page.on('pageerror',lambda e:print(e))
 page.goto(Path('../outputs/节气光历.html').resolve().as_uri()+'?date=2028-02-29&h=3.55&time=00:00')
 page.wait_for_function('() => window.ready')
 print('leapDay',page.evaluate("()=>[lightCalendar.get().date,lightCalendar.get().minute]"))
 page.evaluate("()=>{lightCalendar.date('2028-12-31',true);lightCalendar.play('year')}")
 page.wait_for_timeout(440)
 a=page.evaluate("()=>{lightCalendar.play('');const s=lightCalendar.get();return [s.date,s.minute===s.day.noon]}")
 assert a[0].startswith("2028-01-") and a[1],a
 print('cross year',a)
 r=page.evaluate("""()=>{
 const a=lightCalendar;
 a.date('2026-11-07',true);a.param({w:4.12,d:6.1,ridge:4.71,eave:3.22,lat:31.33,lon:120.76,angle:1.5});
 const s=a.get(),audit=a.check();
 return {errors:audit.errors,structure:audit.structure,noon:s.day.noon,coord:s.plan.pins[9].xyz,hit:s.hit,wall:s.plan.gap};
 }""")
 print(r)
 Path('measured.json').write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf8')
 b.close()
