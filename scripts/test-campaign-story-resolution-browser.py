"""N4D smartphone UI against the actual isolated Worker handler, local CAS only."""
import json,shutil,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
site=Path(sys.argv[1] if len(sys.argv)>1 else 'site').resolve()
chrome=shutil.which('google-chrome') or shutil.which('chromium');assert chrome
progression='--progression-child' in sys.argv
server=subprocess.Popen(['node','scripts/test-campaign-story-room-browser-server.mjs','--progression' if progression else '--resolution'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
try:
 fixture=json.loads(server.stdout.readline())
 def send(uid,body):
  server.stdin.write(json.dumps({'uid':uid,'body':body})+'\n');server.stdin.flush()
  r=json.loads(server.stdout.readline());assert r['status']==200,r
  return r['result']
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
  ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
  ctx.route('**/*',lambda route:route.abort())
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><section id="bcCampaignPreview" class="cp-workspace"><main><section id="host"></section></main></section>')
  page.add_style_tag(path=str(site/'css/campaign.css'))
  for name in ['custom-scenarios.js','campaign-company.js','campaign-narrative.js','campaign-navigation.js','campaign-narrative-online.js']:page.add_script_tag(path=str(site/'js'/name))
  page.expose_function('requestAPI',send)
  page.evaluate("""uid=>{window.pane=BCNarrativeOnline.create({host:document.querySelector('#host'),request:d=>requestAPI(uid,d),uid,alive:()=>true,onBack:()=>{}})}""",'owner')
  page.get_by_role('button',name='Apri campagna').click()
  page.get_by_role('button',name='Gestisci campagna',exact=True).click()
  page.get_by_text('Battaglia 1 · Prenotata').wait_for()
  page.get_by_role('button',name='Riprogramma',exact=True).click()
  page.get_by_label('Motivazione').fill('Nuova disponibilità')
  page.get_by_label('Confermo l’operazione.').check()
  page.get_by_role('button',name='Conferma',exact=True).click()
  page.get_by_text('Battaglia 1 · Disponibile').wait_for()
  assert send('player',{'action':'read','id':fixture['id']})['ownLock'] is None
  for i in range(1,4):
   page.locator('article.cp-member').filter(has_text=f'Battaglia {i} ·').get_by_role('button',name='Escludi incontro').click()
   page.get_by_label('Motivazione').fill('Non disputabile')
   page.get_by_label('Confermo l’operazione.').check()
   page.get_by_role('button',name='Conferma',exact=True).click()
   page.get_by_text(f'Battaglia {i} · Esclusa').wait_for()
  page.get_by_role('button',name='Decisione motivata sul nodo').click()
  page.get_by_label('Esito').select_option('evil')
  page.get_by_label('Motivazione').fill('Decisione condivisa')
  page.get_by_label('Confermo l’operazione.').check()
  page.get_by_role('button',name='Conferma',exact=True).click()
  if progression:
   page.get_by_role('heading',name='Incontri · La torre silenziosa').wait_for()
   page.get_by_role('button',name='Cronache',exact=True).click()
   page.get_by_role('heading',name='Cronaca narrativa').wait_for()
   page.get_by_role('button',name='Gestisci campagna',exact=True).click()
   assert send('player',{'action':'read','id':fixture['id']})['view']['current']=='torre'
   for i in range(1,4):
    page.locator('article.cp-member').filter(has_text=f'Battaglia {i} ·').get_by_role('button',name='Escludi incontro').click()
    page.get_by_label('Motivazione').fill('Non disputabile')
    page.get_by_label('Confermo l’operazione.').check()
    page.get_by_role('button',name='Conferma',exact=True).click()
    page.get_by_text(f'Battaglia {i} · Esclusa').wait_for()
   page.get_by_role('button',name='Decisione motivata sul nodo').click()
   page.get_by_label('Esito').select_option('draw')
   page.get_by_label('Motivazione').fill('Decisione condivisa')
   page.get_by_label('Confermo l’operazione.').check()
   page.get_by_role('button',name='Conferma',exact=True).click()
   page.get_by_role('heading',name='Finale raggiunto · La tregua').wait_for()
   page.get_by_role('button',name='Concludi campagna').click()
   page.get_by_label('Motivazione').fill('Campagna completata')
   page.get_by_label('Confermo la conclusione.').check()
   page.get_by_role('button',name='Concludi',exact=True).click()
   page.get_by_text('Campagna conclusa · Campagna completata').wait_for()
   assert send('player',{'action':'read','id':fixture['id']})['status']=='completed'
   page.get_by_role('button',name='Torna alle narrative').click()
   page.get_by_text('Concluse (1)').click()
   page.get_by_role('button',name='Apri campagna').click()
   page.get_by_role('button',name='Percorso narrativo',exact=True).click()
   page.get_by_text('Finale raggiunto · La tregua').wait_for()
  else: page.get_by_text('Nodo concluso · Male').wait_for()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  assert send('player',{'action':'ownRoster','id':fixture['id']})['revision']==1
  assert not errors,errors
  ctx.close();browser.close()
 print('NARRATIVE RESOLUTION MOBILE: real handler, reschedule, release, exclude, motivated node decision, unchanged roster — passed')
finally:
 server.terminate();server.wait(timeout=10)

if not progression: subprocess.run([sys.executable,__file__,str(site),'--progression-child'],check=True)
