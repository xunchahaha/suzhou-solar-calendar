from pathlib import Path
from openpyxl import load_workbook
from xml.etree import ElementTree as ET
from PIL import Image
import csv,sys,json,re,math
sys.path.insert(0,'check_deps')
import ezdxf
root=Path('../outputs')
f=root/'光历资料'/'默认放样'
a=list(csv.reader((f/'铜钉坐标.csv').open(encoding='utf-8-sig')))[1:]
x=load_workbook(f/'铜钉坐标.xlsx',read_only=True)
b=list(x['铜钉坐标'].values)[3:]
offsets=list(x['正午偏差'].values)[3:]
assert len(offsets)==24
svg=ET.parse(f/'原寸放样.svg').getroot()
box=list(map(float,svg.attrib['viewBox'].split()))
assert float(svg.get('width')[:-2])==box[2] and float(svg.get('height')[:-2])==box[3] and svg.get('width').endswith('mm')
ns={'s':'http://www.w3.org/2000/svg'}
assert svg.find('s:rect[@id="scale-100mm"]',ns).get('height')=='100'
d=ezdxf.readfile(f/'原寸放样.dxf')
print('DXF',d.dxfversion,'ezdxf',ezdxf.__version__)
report=d.audit()
assert d.dxfversion=='AC1009' and not report.errors
circles=sorted(d.modelspace().query('CIRCLE'),key=lambda c:c.dxf.center.y)
assert len(a)==len(b)==len(circles)==len(svg.findall('.//s:circle',ns))==13
err=0
for i,(row,sheet,circle) in enumerate(zip(a,b,circles)):
 assert sheet[0]==row[0] and sheet[1]==row[1]
 assert row[4]=='可定位'
 group=svg.find('s:g[@id="'+row[0]+'"]',ns)
 assert group is not None and float(group.find('s:circle',ns).get('r'))==circle.dxf.radius==13
 coords=list(map(float,re.match(r'translate\(([^ ]+) ([^)]+)',group.get('transform')).groups()))
 dec=math.asin(math.sin(math.radians(23.439291111))*math.cos(math.radians(i*15)))
 y=750+3550*math.tan(math.radians(31.31)-dec)
 for obj in [(coords[0],-coords[1]),circle.dxf.center,(float(row[5]),float(row[6])),sheet[5:7]]:
  err=max(err,abs(obj[0]-2000),abs(obj[1]-y))
 assert float(row[7])==sheet[7]==0
assert err<=.000501
png=list((root/'review').glob('*.png'))+[f/'当前画面.png']
for p in png:
 im=Image.open(p);assert im.size==(1920,1080);im.verify()
res={'CAD':d.dxfversion,'reader':'ezdxf '+ezdxf.__version__,'errors':len(report.errors),'fixes':len(report.fixes),'CSV':len(a),'XLSX':len(b),'deviations':len(offsets),'R12_circles':len(circles),'svgSizeMm':box[2:],'pinDiameterMm':26,'maxSerializationErrorMm':err,'pngCount':len(png),'imageSize':[1920,1080]}
print(json.dumps(res,ensure_ascii=False))
Path('files.json').write_text(json.dumps(res,ensure_ascii=False,indent=2),encoding='utf8')
