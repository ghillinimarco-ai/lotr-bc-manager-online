"""Actual PWA tutorial, isolated network routing; phone and tablet."""
import shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
site=Path('site').resolve()
chrome=shutil.which('google-chrome') or shutil.which('chromium')
assert chrome
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 for width,height,chapter in [(390,844,'campaign-player'),(1024,768,'campaign-admin')]:
  ctx=browser.new_context(viewport={'width':width,'height':height},service_workers='block',has_touch=width<500)
  page=ctx.new_page();external=[];errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  def route_all(route):
   url=urlparse(route.request.url)
   if url.netloc!='tutorial.test':
    external.append(route.request.url.split('?')[0]);return route.abort()
   file=site/(url.path.lstrip('/') or 'index.html')
   if not file.is_file():return route.abort()
   return route.fulfill(path=str(file))
  ctx.route('**/*',route_all)
  page.goto('https://tutorial.test/')
  page.evaluate('window.BCBootReady')
  page.locator('#bcGateSkip').click()
  page.locator('#bcAudioGate').wait_for(state='detached')
  page.evaluate("document.getElementById('introSkip')?.click()")
  page.locator('#intro').wait_for(state='detached')
  page.locator('#tutPanoramaBtn').click()
  menu=page.locator('#bcTutorialMenu')
  assert menu.locator('.bc-tutorial-chapter').count()==11
  assert menu.locator('.bc-tutorial-art img').count()==11
  card=menu.locator('[data-tutorial-start="'+chapter+'"]')
  assert 'Anteprima sandbox' in card.inner_text()
  assert menu.locator('.bc-tutorial-panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  original=page.evaluate("JSON.stringify({db:DB,tab:tab,progress:BCTutorialProgress.summary()})")
  external.clear()
  card.click()
  page.wait_for_function('window.__tutOpen && BCTutorialSandbox.active')
  page.locator('#tutOverlay .tut-ok').click()
  page.wait_for_function("window.__tutStep===1")
  ctx.set_offline(True)
  target=page.locator('#bcTutorialCampaignDemo [data-tut-campaign-action]')
  # Non-permitted navigation cannot advance the lesson or mutate the actual app.
  page.evaluate("document.querySelector('#nav button[data-tab]').click()")
  assert page.evaluate('window.__tutStep===1 && tab==="bat"')
  target.click()
  page.wait_for_function("window.__tutStep===2")
  assert target.inner_text()==('Compagnia' if chapter=='campaign-player' else 'Gestione')
  # Backward navigation replays the prior local fixture.
  page.locator('.tut-back:visible').last.click()
  page.wait_for_function("window.__tutStep===1")
  target.click()
  page.wait_for_function("window.__tutStep===2")
  target.click()
  page.wait_for_function("window.__tutStep===3")
  target.click()
  page.wait_for_function("window.__tutStep===4")
  page.locator('#tutOverlay .tut-ok').click()
  page.wait_for_function('!window.__tutOpen && !BCTutorialSandbox.active')
  assert original==page.evaluate("JSON.stringify({db:DB,tab:tab,progress:BCTutorialProgress.summary()})")
  assert not external,external
  assert not errors,errors
  ctx.close()
 browser.close()
print('CAMPAIGN TUTORIAL PASSED: eleven illustrated cards, phone/tablet, both previews, offline actions, guard, back and restoration, no external traffic')
