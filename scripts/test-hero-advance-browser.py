"""Shared roster engine: actual hero modal, manual and deterministic 2D6 virtual rolls."""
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
  if url.netloc!='advance.test':return route.abort()
  file=site/(url.path.lstrip('/') or 'index.html')
  if not file.is_file():return route.abort()
  return route.fulfill(path=str(file))
 ctx.route('**/*',route_all)
 page.goto('https://advance.test/')
 page.evaluate('window.BCBootReady')
 page.locator('#bcGateSkip').click()
 page.locator('#bcAudioGate').wait_for(state='detached')
 page.evaluate("document.getElementById('introSkip')?.click()")
 page.locator('#intro').wait_for(state='detached')
 # Only the detached, fictional browser context is changed. Nothing calls a real account.
 page.evaluate("army().data=S=BCTutorialFixtures.create('advancement');tab='h';render();BCAdvancement.openHeroAdvancement(S.h[0])")
 modal=page.locator('#bcHeroAdvanceModal')
 rows=modal.locator('.bc-hero-roll')
 first=rows.nth(0);second=rows.nth(1)
 first.locator('[data-roll-value="5"]').click()
 assert second.locator('[data-roll-value="5"]').is_disabled()
 first.locator('[data-roll-value="6"]').click()
 assert second.locator('[data-roll-value="5"]').is_enabled()
 assert second.locator('[data-roll-value="6"]').is_disabled()
 second.locator('[data-roll-value="9"]').click()
 assert first.locator('[data-roll-value="9"]').is_disabled()
 # Even a manipulated native select cannot persist a duplicate.
 page.evaluate("document.querySelector('#bcHeroRoll1').value='6'")
 modal.locator('[data-hero-advance="confirm-rolls"]').click()
 assert page.evaluate('!S.h[0].advHeroRolls')
 assert modal.is_visible()
 modal.locator('[data-hero-advance="cancel"]').click()
 page.evaluate("()=>{BCAdvancement.openHeroAdvancement(S.h[0]);window.diceBytes=[1,2,0,3,3,4];const orig=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=function(a){if(a.length===1&&diceBytes.length){a[0]=diceBytes.shift();return a}return orig(a)}}")
 modal.locator('.bc-dice-trigger').click()
 dice=page.locator('#bcDiceModal')
 dice.locator('[data-dice="use"]').wait_for()
 assert '1 tiro ripetuto automaticamente' in dice.locator('.bc-dice-result').inner_text()
 assert dice.locator('.bc-dice-total').all_inner_texts()==['2 + 3 = 5','4 + 5 = 9']
 dice.locator('[data-dice="use"]').click()
 page.wait_for_function('S.h[0].advHeroRolls?.values?.join(",")==="5,9"')
 assert modal.locator('.bc-hero-roll').first.get_by_text('Courage:',exact=False).count()==1
 assert modal.locator('.bc-hero-roll').first.get_by_text('Intelligence:',exact=False).count()==1
 # Load an old duplicate checkpoint; first is preserved, second cannot select the old total.
 modal.locator('[data-hero-advance="cancel"]').click()
 page.evaluate("S.h[0].advHeroRolls={path:S.h[0].path,values:[5,5]};BCAdvancement.openHeroAdvancement(S.h[0])")
 assert 'Risultato 5' in modal.locator('.bc-hero-roll').nth(0).inner_text()
 assert modal.locator('.bc-hero-roll').nth(1).locator('[data-roll-value="5"]').is_disabled()
 assert not errors,errors
 ctx.close();browser.close()
print('HERO ADVANCEMENT MOBILE PASSED: full labels, disabled duplicate manual keys, confirmation rejection, repeated virtual second roll and legacy recovery')
