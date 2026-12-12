"""Render illustrations for the manual from the current distribution.
Pass the Chromium path as the first argument. Use a clean, anonymous document context.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
base='https://guide.invalid/'
def render_asset(r):
 if not r.request.url.startswith(base):return r.abort()
 asset=Path(__file__).resolve().parents[1]/'docs'/(urlsplit(r.request.url).path.strip('/') or 'index.html')
 if asset.is_file():return r.fulfill(path=asset)
 return r.abort()
folder=Path(__file__).parent/'guide-images'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--font-render-hinting=none','--disable-gpu'])
 def shot(name,path,width,selector=None,height=300,top=0):
  page=b.new_page(viewport={'width':width,'height':1000},device_scale_factor=1.5,service_workers='block',locale='hr-HR')
  page.route('**/*',render_asset)
  page.goto(base+path,wait_until='networkidle')
  # Use installed Arial-compatible font on the headless PDF host.
  page.add_style_tag(content='*{font-family:"Liberation Sans","DejaVu Sans",sans-serif!important}')
  page.evaluate('document.fonts.ready')
  if name=='postavke':page.locator('#calendar-updates summary').click()
  if selector:
   area=page.locator(selector).first.bounding_box()
   crop={'x':area['x'],'y':area['y']+top,'width':area['width'],'height':min(height,area['height']-top)}
  else:crop={'x':0,'y':top,'width':width,'height':height}
  page.screenshot(path=str(folder/(name+'.png')),clip=crop)
  print(name,crop,flush=True)
  page.close()
 shot('pocetni-zaslon','',390,height=264)
 shot('regija-poredak','?statistika=regija',1030,'#region-ranking',134)
 shot('europa','?odjeljak=medunarodne&vrsta=brm',1040,'#other',263)
 shot('karta','?odjeljak=karta&podrucje=europa',1040,'#mapCanvas',420)
 shot('croultra','?statistika=croultra',1020,'.hr-rank-filters',140)
 shot('postavke','?odjeljak=postavke',980,'.checked-sources',216)
 shot('telefon-europa','?odjeljak=medunarodne&vrsta=brm',390,'#other',427)
 b.close()
