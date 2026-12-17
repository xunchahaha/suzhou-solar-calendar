from playwright.sync_api import sync_playwright
from pathlib import Path
import json,math,time
root=Path.cwd().parent/'outputs'
out=root/'光历资料'/'默认放样'
flags=['--enable-gpu','--force-high-performance-gpu','--disable-background-timer-throttling']
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True,args=flags)
 pg=b.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1,offline=True,accept_downloads=True)
 errs=[]; net=[]; tests=[]; artifact={}
 pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.on('console',lambda m:errs.append(m.text[:512]) if m.type=='error' else None)
 pg.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 def check(c,t):
    assert c,t
    tests.append(t)
 def goto(name,q=''):
    pg.goto((root/name).as_uri()+q)
    pg.wait_for_function('() => window.ready===true',timeout=30000)
    pg.wait_for_timeout(810)
 def ev(js):
    return pg.evaluate("()=>{const a=lightCalendar,s=a.get(),cam=a.camera3d;"+js+"}")
 goto('节气光历.html')
 check(ev("return s.date==='2026-11-07'&&s.camera==='全貌'&&s.minute===s.day.noon&&s.plan.pins.length===13"),'默认立冬真太阳时正午')
 check(ev("return s.zones.length===13&&!document.querySelector('#ui').classList.contains('open')"),'默认关抽屉及 13 个陈设分区')
 pg.locator('#open').click()
 pg.wait_for_timeout(380)
 for suffix in ['csv','xlsx','svg','dxf','png','audit']:
    with pg.expect_download(timeout=60000) as d:
        pg.locator(f'[data-save="{suffix}"]').evaluate('(e)=>e.click()') if suffix=='audit' else pg.locator(f'[data-save="{suffix}"]').click()
    file=out/('铜钉坐标.'+suffix if suffix in ('csv','xlsx') else '原寸放样.'+suffix if suffix in ('svg','dxf') else '当前画面.png') if suffix!='audit' else Path('actual.json')
    d.value.save_as(file)
    check(file.stat().st_size>1500,'页面导出 '+suffix)
    print('保存',file,file.stat().st_size,flush=True)
 r=json.load(open('actual.json',encoding='utf8'))
 check(not r['errors'] and not r['structure'] and r['room']==211 and r['gardenLower']==69,'浏览器自检零错误、零建筑交叠')
 q=json.load(open('audit.json',encoding='utf8'))
 check(r['items']==q['items'],'打包后的 280 件与清单生成输入逐项相同')
 pg.locator('#panel').get_by_text('铜钉',exact=True).first.click()
 pg.keyboard.press('Escape')
 pg.wait_for_timeout(400)
 check(ev("return !document.querySelector('#ui').classList.contains('open') && s.camera==='铜钉'"),'机位与 Esc')
 for target in ['2026-02-04','2026-11-07']:
    x,y=ev("const q=cam.position.clone().fromArray(s.plan.pins[9].xyz).project(cam);return [(1+q.x)*960,(1-q.y)*540]")
    pg.mouse.move(x,y)
    check('立冬' in pg.locator('#pin-tip').inner_text() and pg.locator('#pin-tip').is_visible(),'铜钉悬签 '+target)
    pg.mouse.click(x,y)
    check(ev('return s.date')==target,'铜钉双节气切换 '+target)
 pg.locator('button.term').get_by_text('清明',exact=True).first.click() if False else pg.locator('button.term').filter(has_text='清明').click()
 check(ev("return s.date==='2026-04-05'&&s.minute===s.day.noon"),'点击清明跳真正午')
 pg.locator('#hour-slide').focus(); pg.keyboard.press('Home')
 check(ev("return s.minute===0&&s.sun.alt<0"),'时间滑杆与夜间')
 pg.locator('#noon').click();check(ev('return s.day.noon===s.minute'),'回到正午')
 for mode in ['day','year']:
    pg.locator('#play-'+mode).click(); pg.wait_for_timeout(620)
    check(ev('return s.playing')==mode and ev("return s.minute===s.day.noon" if mode=='year' else "return s.minute>s.day.rise"),mode+' 播放')
    pg.locator('#play-'+mode).click()
 pg.locator('#open').click();pg.wait_for_timeout(380)
 pg.locator('#input-h').fill('3.72');pg.locator('#input-h').press('Enter');pg.locator('#fold').click()
 check(ev("return s.plan.gap<0&&s.plan.p.fold===true&&s.plan.winter.xyz[2]>0&&s.plan.winter.valid"),'冬至临界与折线上墙')
 pg.locator('#input-x').fill('2.111');pg.locator('#input-x').press('Enter')
 check(ev("return s.plan.warnings.some(v=>v.includes('椽子'))"),'压椽提示')
 pg.locator('#input-x').fill('2.000');pg.locator('#input-x').press('Enter')
 pg.locator('#panel summary').filter(has_text='实测').click()
 for key,val in [('angle',7),('w',4.12),('d',6.1),('ridge',4.71),('eave',3.22),('lat',31.33),('lon',120.76)]:
    pg.locator('#input-'+key).fill(str(val));pg.locator('#input-'+key).press('Enter')
    check(abs(ev('return s.plan.p.'+key)-val)<1e-8,'实测 '+key)
 check(ev("return s.plan.pins[2].xyz[0]>2&&Math.abs(s.sun.az-180)<1e-6"),'偏角坐标与真正午保持')
 pg.locator('#panel summary').filter(has_text='分区自查').click()
 pg.locator('#zones').select_option(label='书画案')
 check(ev("return s.zone==='书画案' && a.engine.scene.children.filter(g=>g.visible).length===1"),'陈设分区隔离')
 pg.locator('#zones').select_option(index=0)
 pg.keyboard.press('Escape')
 pg.set_viewport_size({'width':690,'height':860});pg.wait_for_timeout(350)
 check(ev("a.camera('全貌');return a.engine.scene.children.filter(g=>g.visible&&g.userData.layer!=='metal').every(g=>g.children.every(o=>{const attr=o.geometry.attributes.position;for(let i=0;i<attr.count;i+=71){let q=cam.position.clone().fromBufferAttribute(attr,i).project(cam);if(Math.abs(q.x)>1||Math.abs(q.y)>1)return false}return true}))"),'窄屏可见模型取样不裁边')
 pg.set_viewport_size({'width':1920,'height':1080})
 goto('节气光历·未压缩.html','?cam=tea&date=2026-03-20&time=13:05&h=3.55&hide=1')
 check(ev("return s.hit.includes('酥饼碟')&&s.hide&&s.camera==='茶席'"),'未压缩版离线和网址参数复现非正午落物')
 check(not net,'无联网请求')
 check(not errs,'无 JS 或 WebGL 报错 '+str(errs))
 artifact={'passed':len(tests),'checks':tests,'errors':errs,'externalRequests':net,'version':b.version}
 (Path('e2e.json')).write_text(json.dumps(artifact,indent=2,ensure_ascii=False),encoding='utf8')
 print(artifact,flush=True)
 b.close()
