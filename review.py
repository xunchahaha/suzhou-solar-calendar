"""离线复拍。安装 Python Playwright 后运行 python review.py --album 或 --preview。"""
import argparse
from datetime import datetime
from pathlib import Path
import json
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "review"
HTML = ROOT / "节气光历.html"
VIEWS = "全貌 茶室 天井 铜线 光柱 铜钉 茶席 条案 书案 博古 侧光 仰望 院望 屋檐".split()
EXTRAS = [
    ("15_夏至近端", "铜线", "夏至", "noon", 3.55, False, False),
    ("16_夏至窗下", "茶室", "夏至", "noon", 3.55, False, False),
    ("17_冬至折墙", "铜线", "冬至", "noon", 3.72, True, True),
    ("18_夜灯", "茶室", "立冬", "20:00", 3.55, False, False),
    ("19_春分酥饼碟", "茶席", "春分", "13:05", 3.55, False, False),
    ("20_夏日天井", "天井", "夏至", "noon", 3.55, False, False),
    ("21_冬日天井", "天井", "冬至", "noon", 3.55, False, False),
]

def launch(p, preview):
    flags = ['--enable-gpu', '--force-high-performance-gpu']
    for browser in ['chrome','msedge',None]:
        try:
            return p.chromium.launch(channel=browser, args=flags, headless=not preview)
        except Exception:
            if not browser:
                raise

def start(page, args):
    query = dict(cam=args.cam, date=args.date, time=args.time, h=args.h, x=args.x,
                 diam=args.diam, fold=int(args.fold), ui=int(args.preview or args.ui),
                 zone=args.zone)
    if args.album:
        query['year']=2026
    if not args.preview:
        query['still']=2.1
    page.goto(HTML.as_uri() + '?' + urlencode(query))
    page.wait_for_function('() => window.ready === true',timeout=60000)
    page.wait_for_timeout(860)

def output_file(folder, title):
    folder.mkdir(parents=True, exist_ok=True)
    return folder / title

def album(page):
    records=[]
    def capture(name, view, day, time, h, fold, panel):
        r=page.evaluate("""([view,date,time,h,fold,panel,show]) => {
           const a=window.lightCalendar;
           a.param({h,fold});a.date(date,true);a.minute(time);
           a.hide(!show);
           const root=document.querySelector('#ui');
           if(panel!==root.classList.contains('open'))document.getElementById(panel?'open':'close').click();
           a.camera(view);a.render(2.1);
           const s=a.get();
           return {camera:view,date:s.date,minute:s.minute,hit:s.hit,point:s.lightPoint,
                    h,fold,alt:s.sun.alt,az:s.sun.az,warning:s.plan.warnings};
        }""",[view,day,time,h,fold,panel,panel or name.startswith("00_")])
        page.wait_for_timeout(420 if panel else 180)
        filename=name+'.png'
        page.screenshot(path=output_file(OUTPUT,filename),timeout=30000)
        print(filename,r['hit'],flush=True)
        records.append(dict(file=filename,**r))
    capture("00_初见", "全貌","立冬","noon",3.55,False,False)
    for i,view in enumerate(VIEWS,1):
        capture(f"{i:02}_{view}",view,"立冬","noon",3.55,False,False)
    for extra in EXTRAS:
        capture(*extra)
    (OUTPUT/'拍摄条件.json').write_text(json.dumps(dict(viewport=[1920,1080],deviceScaleFactor=1,still=2.1,frames=records),ensure_ascii=False,indent=2),encoding='utf8')

def main():
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--preview', action='store_true',help='打开本地预览，将下载写入固定文件夹')
    group.add_argument('--album', action='store_true',help='重拍默认相册，将同名图片替换')
    group.add_argument('--audit', action='store_true',help='运行模型自检并将报告写入 review/手动')
    parser.add_argument('--cam',default='全貌')
    parser.add_argument('--date',default='立冬')
    parser.add_argument('--time',default='noon')
    parser.add_argument('--h',type=float,default=3.55)
    parser.add_argument('--x',type=float,default=2.0)
    parser.add_argument('--diam',type=float,default=30)
    parser.add_argument('--fold',action='store_true')
    parser.add_argument('--ui',action='store_true')
    parser.add_argument('--zone',default='')
    a=parser.parse_args()
    if a.album:
        a.cam,a.date,a.time,a.h,a.x,a.diam,a.zone,a.fold='全貌','立冬','noon',3.55,2,30,'',False
    manual=OUTPUT/'手动'
    def save(download):
        path=output_file(manual,datetime.now().strftime('%Y%m%d-%H%M%S-')+download.suggested_filename)
        download.save_as(path)
        print(path,flush=True)
    with sync_playwright() as p:
        b=launch(p,a.preview)
        context=b.new_context(viewport=None if a.preview else dict(width=1920,height=1080),
            no_viewport=a.preview,offline=True,device_scale_factor=None if a.preview else 1,accept_downloads=True)
        page=context.new_page()
        page.on('pageerror',lambda e:print('页面错误',e,flush=True))
        page.on('download',save)
        start(page,a)
        if a.preview:
            print('预览已经打开。下载保存到',manual,flush=True)
            try:
                page.wait_for_event('close',timeout=0)
            except Exception:
                if b.is_connected() and not page.is_closed():
                    raise
        elif a.album:
            album(page)
        elif a.audit:
            info=page.evaluate("() => window.lightCalendar.check()")
            output_file(manual,'自检.json').write_text(json.dumps(info,ensure_ascii=False,indent=2),encoding='utf8')
            print(info['room'],info['gardenLower'],info['errors'])
        else:
            dest=output_file(manual,datetime.now().strftime('%Y%m%d-%H%M%S-')+(a.zone or a.cam)+'.png')
            page.screenshot(path=dest)
            print(dest)
        if b.is_connected():
            b.close()

if __name__=='__main__':
    main()
