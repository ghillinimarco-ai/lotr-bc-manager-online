import os, urllib.request, json, subprocess, tempfile, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
if os.environ.get('FIREBASE_DATABASE_EMULATOR_HOST')!='127.0.0.1:9051' or os.environ.get('FIREBASE_AUTH_EMULATOR_HOST')!='127.0.0.1:9099':
    raise RuntimeError('Only loopback emulators on the expected ports are supported')
root=Path(tempfile.mkdtemp(prefix='campaign-browser-'))
shutil.copytree('www',root,dirs_exist_ok=True)
shutil.copyfile('tests/campaign/browser/index.html',root/'cloud-test.html')
subprocess.run(['node_modules/.bin/esbuild','tests/campaign/browser/harness.mjs','--bundle','--platform=browser','--target=chrome100','--format=esm','--outfile='+str(root/'cloud-test.js')],check=True)
chrome=os.environ.get('CAMPAIGN_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
if not chrome: raise RuntimeError('Chromium/Chrome not installed')
server=subprocess.Popen(['python','-m','http.server','8076','--bind','127.0.0.1','--directory',str(root)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def codes():
    return json.load(urllib.request.urlopen('http://127.0.0.1:9099/emulator/v1/projects/demo-bc-campaign/oobCodes'))['oobCodes']
try:
  with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
    pages=[]
    for who in ('alice','bob'):
      context=browser.new_context(viewport={'width':1000,'height':900})
      page=context.new_page()
      page.on('pageerror',lambda e: print('PAGE ERROR',e,flush=True))
      page.goto('http://127.0.0.1:8076/cloud-test.html')
      page.wait_for_function('window.test && test.ready()')
      email='browser-'+who+'@example.test'
      uid=page.evaluate('(email)=>test.signUp(email)',email)
      code=next(x['oobCode'] for x in codes() if x['email']==email)
      page.evaluate('(code)=>test.verify(code)',code)
      pages.append((page,uid)); print('Account verified',who,flush=True)
    (a,au),(b,bu)=pages
    cid=a.evaluate('test.create()'); invite=a.evaluate('cid=>test.invite(cid)',cid)
    b.evaluate('code=>test.join(code)',invite)
    a.evaluate('cid=>test.submit(cid,"Sentinelle")',cid);b.evaluate('cid=>test.submit(cid,"Custodi")',cid)
    originalA=a.evaluate('cid=>test.roster(cid)',cid);originalB=b.evaluate('cid=>test.roster(cid)',cid)
    challenge=a.evaluate('([cid,uid])=>test.request(cid,uid)',[cid,bu]);b.evaluate('c=>test.accept(c)',challenge)
    a.evaluate('c=>test.mount(c,"create")',challenge);b.evaluate('c=>test.mount(c,"resume")',challenge)
    fa=a.frame_locator('#game');fb=b.frame_locator('#game')
    for f in (fa,fb):
      f.locator('#friendly-status').wait_for()
      print('status:',f.locator('#friendly-status').inner_text(),flush=True)
    def click(f,act):
      f.locator('[data-bc-lobby="'+act+'"]').first.click(timeout=10000)
    a.wait_for_function('test.state()?.connected && test.state()?.hostOnline && test.state()?.guestOnline')
    b.wait_for_function('test.state()?.connected && test.state()?.hostOnline && test.state()?.guestOnline')
    for pg in (a,b):
      frame=pg.frames[1]
      print('state',pg.evaluate('test.state()'),flush=True)
      print('engine',frame.evaluate('({name:army().name, faction:bc().name,rating:rH()+rT()+rW(),wanderer:!!S.wand,lobby:BCLobby.isActive(),scenarios:!!window.BCScenarios,ratingApi:!!window.BCBattleRating})'),flush=True)
      print('frame text',frame.locator('body').inner_text()[:1800],flush=True)
    click(fa,'prepare');click(fa,'adv:none')
    fa.locator('#bcSetupScenario').select_option('1');click(fa,'scenario:manual')
    click(fa,'ready');click(fb,'ready');click(fa,'match:start')
    fa.locator('[data-bc-online-criterion="0"]').select_option('5')
    fb.locator('[data-bc-online-criterion="0"]').select_option('3')
    # MVP gating and selection
    for f in (fa,fb):
      f.locator('[data-bc-lobby="match:finish"]').first.wait_for()
      mvp=f.locator('[data-bx="h.0.3"]').first
      mvp.evaluate('(el)=>{el.closest("details").open=true;el.click()}')
      assert '✓ MVP:' in f.locator('[data-bc-mvp-status]').inner_text()
      print('MVP:',f.locator('[data-bc-mvp-status]').inner_text(),flush=True)
    click(fa,'match:finish');click(fb,'match:finish')
    click(fa,'match:apply');click(fb,'match:apply')
    a.wait_for_function('test.state()?.closed===true',timeout=15000)
    b.wait_for_function('test.state()?.closed===true',timeout=15000)
    for page in (a,b):
      frame=page.frames[1]
      print('temporary history:',frame.evaluate('S.campaignHistory'),flush=True)
      assert len(frame.evaluate('S.campaignHistory'))==1
    assert a.evaluate('cid=>test.roster(cid)',cid)==originalA
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    print('BROWSER INTEGRATION PASSED: real two clients, graphical engine MVP, result, temporary history, cloud roster unchanged',flush=True)
    browser.close()
finally:
  server.terminate()
  server.wait()
  shutil.rmtree(root,ignore_errors=True)
