"""Shared roster engine: multi-rating selection at a smartphone viewport."""
import shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
site=Path('site').resolve()
chrome=shutil.which('google-chrome') or shutil.which('chromium')
assert chrome
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True)
 page=ctx.new_page();errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 def route_all(route):
  url=urlparse(route.request.url)
  if url.netloc!='rating.test':return route.abort()
  file=site/(url.path.lstrip('/') or 'index.html')
  if not file.is_file():return route.abort()
  return route.fulfill(path=str(file))
 ctx.route('**/*',route_all)
 page.goto('https://rating.test/')
 page.evaluate('window.BCBootReady')
 page.locator('#bcGateSkip').click()
 page.locator('#bcAudioGate').wait_for(state='detached')
 page.evaluate("document.getElementById('introSkip')?.click()")
 page.locator('#intro').wait_for(state='detached')
 # Only synthetic companies; all external requests are blocked.
 def setup(gap, assigned=None):
  page.evaluate("""([gap,assigned])=>{document.querySelector('#advMdl')?.remove();army().data=S=BCTutorialFixtures.create('battle');tab='bat';window.BCCampaignOfflineScenario=assigned;render();window.testOpponent=rH()+rT()+rW()+gap}""",[gap,assigned])
  page.locator('#tgo').click()
  page.locator('#advOpp').fill(str(page.evaluate('testOpponent')))
  page.locator('#advMdl [data-a="ok"]').click()
 setup(80)
 modal=page.locator('#advMdl')
 assert modal.get_by_text('obiettivo 75 pt',exact=False).count()==1
 assert modal.locator('[data-a="confirm"]').is_disabled()
 for k in ['infl','rr','rr','xp']:
  modal.locator('[data-a="plus:'+k+'"]').click()
 assert 'Spesi 75 / 80 pt' in modal.inner_text()
 assert modal.locator('[data-a="plus:rr"]').is_disabled()
 assert not page.evaluate('S.adv')
 modal.locator('[data-a="minus:rr"]').click()
 assert modal.locator('[data-a="confirm"]').is_disabled()
 modal.locator('[data-a="plus:rr"]').click()
 modal.locator('[data-a="confirm"]').click()
 assert page.evaluate('S.adv.kind==="multi" && S.adv.counts.rr===2 && S.adv.counts.xp===1 && S.adv.counts.infl===1 && S.adv.cost===75')
 modal.locator('[data-a="skip"]').click()
 assert page.get_by_text('Reroll disponibili:',exact=False).count()==1
 page.locator('[data-advrruse]').click()
 assert page.evaluate('S.adv.rrUsed===1')
 for n in range(3):page.locator('[data-advrruse]').click()
 assert page.locator('[data-advrruse]').is_disabled()
 assert page.evaluate('S.adv.rrUsed===4')
 # Wanderer produces a higher feasible target than multiples of 15, with a unique selection.
 setup(100,'Rescue')
 assert modal.locator('[data-a="plus:amb"]').count()==0
 modal.locator('[data-a="plus:wd"]').click()
 assert modal.locator('[data-a="plus:wd"]').is_disabled()
 modal.locator('[data-a="plus:rr"]').click()
 modal.locator('[data-a="plus:rr"]').click()
 assert modal.locator('[data-a="confirm"]').is_disabled()
 modal.locator('#advBudgetWanderer').select_option(index=1)
 assert modal.locator('[data-a="confirm"]').is_enabled()
 modal.locator('[data-a="no"]').click()
 assert page.evaluate('S.adv == null')
 assert not errors,errors
 ctx.close();browser.close()
print('RATING BUDGET MOBILE PASSED: optimal combinations, overspend, four rerolls, unique Wanderer, locked scenario and cancellation')
