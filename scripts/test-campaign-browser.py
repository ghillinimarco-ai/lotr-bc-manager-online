import os, urllib.request, json, subprocess, tempfile, shutil
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
if os.environ.get('FIREBASE_DATABASE_EMULATOR_HOST')!='127.0.0.1:9051' or os.environ.get('FIREBASE_AUTH_EMULATOR_HOST')!='127.0.0.1:9099':
    raise RuntimeError('Only loopback emulators on the expected ports are supported')
root=Path(tempfile.mkdtemp(prefix='campaign-browser-'))
shutil.copytree('www',root,dirs_exist_ok=True)
shutil.copyfile('tests/campaign/browser/index.html',root/'cloud-test.html')
for filename in ('narrative-lab.html','narrative-lab.js','narrative-fixtures.js'):
    shutil.copyfile('tests/campaign/'+filename,root/filename)
subprocess.run(['node_modules/.bin/esbuild','tests/campaign/browser/harness.mjs','--bundle','--platform=browser','--target=chrome100','--format=esm','--outfile='+str(root/'cloud-test.js')],check=True)
chrome=os.environ.get('CAMPAIGN_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
if not chrome: raise RuntimeError('Chromium/Chrome not installed')
server=subprocess.Popen(['python','-m','http.server','8076','--bind','127.0.0.1','--directory',str(root)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def codes():
    return json.load(urllib.request.urlopen('http://127.0.0.1:9099/emulator/v1/projects/demo-bc-campaign/oobCodes'))['oobCodes']
def export_pdf(page,button,prefix):
    with page.expect_download() as download:
        page.get_by_role('button',name=button,exact=True).click()
    file=download.value
    assert file.suggested_filename.startswith(prefix) and file.suggested_filename.endswith('.pdf')
    data=Path(file.path()).read_bytes()
    assert data.startswith(b'%PDF-1.4') and b'startxref' in data
    page.locator('[data-pdf-status]').wait_for()
    assert 'PDF pronto:' in page.locator('[data-pdf-status]').inner_text()
    return data
def reveal_admin_action(page, action):
    # The asynchronous navigation replaces the entire management body. Wait for
    # the current render before inspecting the initially collapsed details.
    page.locator('#bcCampaignPreview[aria-busy=true]').wait_for(state='detached')
    control=page.locator('.cp-admin-layout [data-cloud="'+action+'"]')
    control.wait_for(state='attached')
    fold=control.locator('xpath=ancestor::details[1]')
    assert fold.count()==1
    if fold.get_attribute('open') is None:
        fold.locator('summary').click()
    control.wait_for()
    return control

try:
  with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
    # The N1 test lab must work offline after loading; it uses only the
    # local model and fictional fixtures, never the existing accounts.
    local=browser.new_context(viewport={'width':390,'height':844})
    lab=local.new_page()
    lab_requests=[]
    lab.on('request',lambda request: lab_requests.append(request.url))
    lab.goto('http://127.0.0.1:8076/narrative-lab.html')
    lab.locator('#status[data-result=valid]').wait_for()
    assert lab.locator('#nodes article').count()==6
    assert '3 incontri' in lab.locator('#projectInfo').inner_text()
    local.set_offline(True)
    lab.get_by_role('button',name='Esegui tutti i 10 casi').click()
    assert 'COLLAUDO 10/10' in lab.locator('#status[data-result=valid]').inner_text()
    for case in ('linear','revisionFuture','cycle','orphan','missing','duplicate','noDraw','revisionReached','revisionBypassed'):
      lab.locator('#case').select_option(case)
      lab.get_by_role('button',name='Esegui verifica',exact=True).click()
      assert lab.locator('#status').get_attribute('data-result')==('valid' if case in ('linear','revisionFuture') else 'invalid'),case
    lab.locator('details summary').click()
    lab.locator('#json').fill('{')
    lab.get_by_role('button',name='Valida JSON').click()
    assert 'JSON RIFIUTATO' in lab.locator('#status[data-result=invalid]').inner_text()
    assert lab.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+1')
    assert all(url.startswith('http://127.0.0.1:8076/') for url in lab_requests),lab_requests
    assert lab.evaluate('localStorage.length===0 && sessionStorage.length===0')
    local.close()
    print('NARRATIVE LOCAL LAB PASSED: 10/10 fictional cases, offline execution, no account/storage/network access',flush=True)
    import runpy
    runpy.run_path('scripts/test-narrative-editor-browser.py')['check_editor'](browser)
    pages=[]
    for who in ('alice','bob'):
      context=browser.new_context(viewport={'width':390,'height':844} if who=='alice' else {'width':1000,'height':900},has_touch=who=='alice')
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
    # E: exercise the same live read-only view at compact phone, landscape,
    # narrow equivalent reflow viewport and large tablet sizes; restore original.
    def check_reflow(pg, label):
      original_viewport=pg.viewport_size
      try:
        for width,height in [(320,640),(390,844),(844,390),(640,480),(1280,800)]:
          pg.set_viewport_size({'width':width,'height':height})
          metrics=pg.locator('#bcCampaignPreview').evaluate("""e=>{
            const main=e.querySelector('main'),nav=e.querySelector('nav'),exit=e.querySelector('header .cp-exit');
            const visible=n=>n.getClientRects().length>0;
            const labels=[...e.querySelectorAll('header .cp-plaque span,nav .cp-plaque span,.cp-home-actions .cp-plaque span')].filter(visible);
            return {workspace:e.scrollWidth<=e.clientWidth+1,main:main.scrollWidth<=main.clientWidth+1,height:main.clientHeight,
              nav:!visible(nav)||(getComputedStyle(nav).flexWrap==='nowrap'&&new Set([...nav.querySelectorAll('button')].filter(visible).map(b=>Math.round(b.getBoundingClientRect().top))).size===1),
              labels:labels.every(n=>n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1),
              plaqueInk:labels.every(n=>{const b=n.parentElement.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(n);const upper=n.parentElement.matches('[data-cloud=list],[data-id=chronicle],[data-id=notifications],[data-id=manage]');return [...r.getClientRects()].filter(t=>t.width>0).every(t=>t.left>=b.left+b.width*.13-1&&t.right<=b.right-b.width*.13+1&&t.top>=b.top+b.height*(upper?.56:.63)-1&&t.bottom<=b.top+b.height*(upper?.80:.85)+1)}),
              masthead:e.dataset.view!=='list'||(()=>{const h=e.querySelector('.cp-heading h1'),s=getComputedStyle(h);return h.scrollWidth<=h.clientWidth+1&&s.fontVariantCaps==='small-caps'&&s.textAlign==='left'&&getComputedStyle(h,'::before').backgroundImage!=='none'})(),
              exit:!visible(exit)||(exit.offsetHeight>=44&&exit.offsetHeight<=65&&exit.scrollWidth<=exit.clientWidth+1&&exit.scrollHeight<=exit.clientHeight+1)};
          }""")
          assert metrics['workspace'] and metrics['main'] and metrics['height']>=85 and metrics['nav'] and metrics['labels'] and metrics['plaqueInk'] and metrics['masthead'] and metrics['exit'], (label,width,height,metrics)
      finally:
        pg.set_viewport_size(original_viewport)
      # Resizing the viewport can clamp scrollLeft; the selected tab must be
      # brought back into view without changing the selected section.
      pg.wait_for_function("""()=>{const n=document.querySelector('#bcCampaignPreview > nav'),c=n.querySelector('[aria-current=page]:not([hidden])');if(n.hidden||!c)return true;const a=c.getBoundingClientRect(),b=n.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1}""")
      print('CAMPAIGN REFLOW PASSED:',label,flush=True)
    # Use the same campaign menu entrypoint as the app, not SDK writes from the test.
    a.locator('#campaign-menu').click()
    a.get_by_role('heading',name='Le mie campagne').wait_for()
    workspace=a.locator('#bcCampaignPreview')
    assert workspace.evaluate("(e)=>e.tagName==='SECTION' && !e.closest('dialog')")
    assert not a.locator('#bcAppHeader').is_visible() and not a.locator('#app').is_visible()
    a.get_by_role('button',name='Uscita modalità campagna').click()
    assert a.locator('#bcAppHeader').is_visible() and a.locator('#app').is_visible()
    a.locator('#campaign-menu').click()
    a.get_by_role('button',name='Crea campagna',exact=True).click()
    a.locator('input[name=name]').fill('Browser battle')
    a.locator('input[name=companyApproval]').uncheck()
    a.locator('form[data-cloud-form=new] button').click()
    a.wait_for_function("document.querySelector('[data-campaign-name]')?.textContent==='Browser battle'")
    cid=a.evaluate('test.campaigns().then(a=>a[0].id)')
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Genera invito condivisibile').wait_for()
    assert a.locator('[data-cloud=section][data-id=manage]').get_attribute('aria-current')=='page'
    a.get_by_role('button',name='Simula classifica').click()
    a.get_by_role('heading',name='Simulazione classifica').wait_for()
    check_reflow(a,'simulazione classifica')
    def check_subpage(pg, columns=None):
      shell=pg.locator('#bcCampaignPreview > main.cp-subpage')
      shell.wait_for()
      assert shell.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
      heading=shell.locator(':scope > h2')
      if heading.count():
        assert heading.evaluate("(e)=>getComputedStyle(e,'::before').backgroundImage.includes('/assets/images/campaign/')")
      if columns is not None:
        assert shell.locator('.cp-sub-layout').evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==columns
    check_subpage(a)
    a.get_by_text('Posizione 1 · Giocatore A',exact=True).wait_for()
    a.get_by_text('Non classificato · Giocatore D',exact=True).wait_for()
    a.get_by_text('Ritirato · Giocatore E',exact=True).wait_for()
    a.locator('input[name=bonus]').fill('5')
    a.get_by_role('button',name='Ricalcola esempio').click()
    a.get_by_text('Posizione 1 · Giocatore B',exact=True).wait_for()
    a.locator('select[name=tie2]').select_option('wins')
    a.get_by_role('button',name='Ricalcola esempio').click()
    a.get_by_role('alert').wait_for()
    assert a.get_by_role('alert').inner_text()=='Spareggi duplicati.'
    assert a.get_by_role('alert').evaluate("""e=>{const r=e.getBoundingClientRect(),m=e.closest('main').getBoundingClientRect();return r.top>=m.top-1&&r.bottom<=m.bottom+1}""")
    a.get_by_role('button',name='Torna alla gestione').click()
    a.get_by_role('button',name='Simula classifica').click()
    a.get_by_text('Posizione 1 · Giocatore A',exact=True).wait_for()
    a.get_by_role('button',name='Torna alla gestione').click()
    print('RANKING SIMULATOR PASSED: fictional results, adjustment, validation, no persistence',flush=True)
    a.get_by_role('button',name='Regolamento campagna',exact=True).click()
    a.get_by_role('heading',name='Regolamento campagna',exact=True).wait_for()
    assert a.locator('.cp-rule-layout').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==1
    assert a.locator('.cp-rule-fieldset').count()==4
    assert a.locator('.cp-rule-history').get_attribute('open') is None
    check_reflow(a,'regolamento')
    a.locator('input[name=majorWin]').fill('7')
    written='Regola A\n<img src=x onerror=alert(1)> testo letterale'
    a.locator('textarea[name=narrativeRules]').fill(written)
    a.locator('input[name=honorRoll]').check()
    a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').check()
    a.get_by_role('button',name='Pubblica regolamento campagna').click()
    a.get_by_text('Versione 1 pubblicata.',exact=True).wait_for()
    a.get_by_text('Versione 1 · Corrente',exact=True).wait_for()
    assert a.locator('.cp-rule-current .cp-rule-score').count()==5
    assert a.locator('.cp-rule-current .cp-rule-score').last.inner_text().startswith('7')
    assert a.locator('.cp-rule-layout').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert a.locator('[data-regulation-text]').inner_text()==written
    assert not a.locator('[data-regulation-text] img').count()
    a.locator('[data-preset-name]').fill('Torneo di prova')
    a.get_by_role('button',name='Salva impostazioni correnti come modello').click()
    a.locator('[data-preset-status]').filter(has_text='Modello salvato solo su questo dispositivo.').wait_for()
    a.locator('input[name=majorWin]').fill('10')
    a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').check()
    a.get_by_role('button',name='Carica nel modulo').click()
    a.locator('[data-preset-status]').filter(has_text='Modello caricato nel modulo.').wait_for()
    assert a.locator('input[name=majorWin]').input_value()=='7'
    assert a.locator('textarea[name=narrativeRules]').input_value()==written
    assert not a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').is_checked()
    with a.expect_download() as downloaded:
      a.get_by_role('button',name='Esporta JSON').click()
    model=json.loads(Path(downloaded.value.path()).read_text())
    assert model['settings']['majorWin']==7 and set(model)=={'format','version','name','settings'}
    model['name']='Importato'
    a.locator('[data-preset-file]').set_input_files({'name':'model.json','mimeType':'application/json','buffer':json.dumps(model).encode()})
    a.get_by_role('button',name='Importa nell’archivio').click()
    a.locator('[data-preset-status]').filter(has_text='Modello importato.').wait_for()
    old_form=a.locator('form[data-cloud-form=rankingConfig]').element_handle()
    a.get_by_role('button',name='Aggiorna regolamento').click()
    old_form.wait_for_element_state('hidden')
    a.locator('#bcCampaignPreview[aria-busy=true]').wait_for(state='detached')
    a.locator('[data-preset-select] option',has_text='Importato').wait_for(state='attached')
    assert a.get_by_text('Versione 1 · Corrente',exact=True).count()==1
    assert not a.get_by_text('Versione 2 · Corrente',exact=True).count()
    a.locator('[data-preset-name]').fill('Completo di prova')
    a.get_by_role('button',name='Salva modello completo (con testo)',exact=True).click()
    a.locator('[data-preset-status]').filter(has_text='Modello salvato solo su questo dispositivo.').wait_for()
    a.locator('textarea[name=narrativeRules]').fill('Bozza non pubblicata')
    a.locator('input[name=majorWin]').fill('11')
    a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').check()
    a.get_by_role('button',name='Carica nel modulo').click()
    assert a.locator('textarea[name=narrativeRules]').input_value()==written
    assert a.locator('input[name=majorWin]').input_value()=='7'
    assert not a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').is_checked()
    with a.expect_download() as downloaded:
      a.get_by_role('button',name='Esporta JSON').click()
    full_model=json.loads(Path(downloaded.value.path()).read_text())
    assert full_model['narrativeRules']==written and full_model['format']=='bc-campaign-regulation-preset'
    a.locator('textarea[name=narrativeRules]').fill('Bozza non pubblicata')
    pdf=export_pdf(a,'Esporta PDF regolamento V1','regolamento-')
    assert b'Regola A' in pdf and b'Bozza non pubblicata' not in pdf
    a.locator('textarea[name=narrativeRules]').fill(written)
    print('FULL REGULATION PRESET AND PDF PASSED: draft separated from published version',flush=True)
    print('RANKING PRESETS UI PASSED: save, load without publish, JSON export/import, persisted local archive',flush=True)
    a.get_by_role('button',name='Torna alla gestione').click()
    scenario={'format':'bc-custom-scenario','version':1,'id':'scenario-browser','name':'Scenario condiviso prova','description':'Testo <img src=x onerror=alert(1)>','ending':{'type':'turns','turns':6},'criteria':[{'label':'Obiettivo','side':'both','type':'fixed','points':4}],'rules':'Testo scenario'}
    local_scenario=dict(scenario,id='scenario-personale',name='Scenario personale prova')
    a.evaluate("(v)=>localStorage.setItem('bc.online.custom.scenarios.v1',JSON.stringify([v]))",local_scenario)
    a.get_by_role('button',name='Libreria scenari',exact=True).click()
    a.locator('[data-scenario-personal]').select_option('0')
    a.get_by_role('button',name='Anteprima scenario personale',exact=True).click()
    a.get_by_text('Anteprima non pubblicata',exact=True).wait_for()
    a.locator('[data-scenario-file]').set_input_files({'name':'scenario.json','mimeType':'application/json','buffer':json.dumps(scenario).encode()})
    a.get_by_role('button',name='Anteprima file scenario',exact=True).click()
    a.locator('[data-scenario-draft]').get_by_text('Scenario condiviso prova',exact=True).wait_for()
    assert not a.locator('[data-scenario-draft] img').count()
    a.locator('[data-scenario-confirm]').check()
    a.get_by_role('button',name='Pubblica copia scenario',exact=True).click()
    a.get_by_text('Scenario pubblicato: Scenario condiviso prova',exact=True).wait_for()
    assert a.evaluate("()=>JSON.parse(localStorage.getItem('bc.online.custom.scenarios.v1'))")==[local_scenario]
    a.get_by_role('button',name='Torna alla gestione').click()
    a.get_by_role('button',name='Genera invito condivisibile').click()
    a.locator('form[data-cloud-form=invite] button').click()
    a.get_by_role('heading',name='Condividi invito').wait_for()
    invite=a.locator('label').filter(has_text='Codice').locator('input').input_value()
    a.get_by_role('button',name='Torna alla campagna').click()
    b.locator('#campaign-menu').click()
    b.get_by_role('button',name='Entra con invito').click()
    b.locator('input[name=code]').fill(invite)
    b.locator('form[data-cloud-form=join] button').click()
    for pg in (a,b):
      pg.get_by_role('button',name='La mia compagnia',exact=True).click()
      pg.get_by_role('button',name='Iscrivi armata personale selezionata').click()
      pg.locator('form[data-cloud-form=enroll] button').click()
      pg.get_by_role('heading',name='La mia compagnia').wait_for()
      pg.get_by_role('button',name='Incontri',exact=True).click()
      pg.get_by_role('button',name='Amichevole offline').wait_for()
      assert pg.locator('[data-cloud=section][data-id=battles]').get_attribute('aria-current')=='page'
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    b.get_by_role('button',name='Libreria scenari',exact=True).click()
    b.get_by_text('Scenario condiviso prova',exact=True).wait_for()
    assert b.locator('.cp-rule-layout').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==2
    assert b.locator('.cp-rule-layout').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert not b.locator('[data-scenario-file]').count()
    b.get_by_text('Definizione scenario',exact=True).click()
    b.get_by_text(scenario['description'],exact=True).wait_for()
    b.get_by_role('button',name='Proposte scenari',exact=True).click()
    proposal=dict(scenario,id='scenario-proposta',name='Scenario proposto dal giocatore')
    b.locator('[data-scenario-file]').set_input_files({'name':'proposta.json','mimeType':'application/json','buffer':json.dumps(proposal).encode()})
    b.get_by_role('button',name='Anteprima file scenario',exact=True).click()
    b.locator('[data-scenario-confirm]').check()
    b.get_by_role('button',name='Invia proposta',exact=True).click()
    b.get_by_text('Proposta inviata: Scenario proposto dal giocatore',exact=True).wait_for()
    assert not b.get_by_role('button',name='Approva e pubblica',exact=True).count()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Libreria scenari',exact=True).click()
    a.get_by_role('button',name='Proposte scenari',exact=True).click()
    a.locator('[data-proposal-reason="s1"]').fill('Scenario approvato')
    a.locator('[data-proposal-confirm="s1"]').check()
    a.get_by_role('button',name='Approva e pubblica',exact=True).click()
    a.get_by_text('Proposta approvata e pubblicata.',exact=True).wait_for()
    b.get_by_role('button',name='Aggiorna proposte',exact=True).click()
    b.get_by_text('Approvata',exact=True).wait_for()
    b.get_by_role('button',name='Torna alla libreria',exact=True).click()
    b.get_by_text('Scenario proposto dal giocatore',exact=True).wait_for()
    b.get_by_role('button',name='Torna alla panoramica').click()
    print('SCENARIO PROPOSAL UI PASSED: player proposal, admin approval, second client catalogue',flush=True)
    print('SHARED SCENARIO CATALOGUE UI PASSED: preview, explicit publish, literal text, local copy unchanged, second account read-only',flush=True)
    b.get_by_role('button',name='Consulta regolamento',exact=True).click()
    b.get_by_text('Versione 1 · Corrente',exact=True).wait_for()
    assert not b.get_by_role('button',name='Pubblica regolamento campagna').count()
    assert not b.locator('[data-ranking-presets]').count()
    assert not b.locator('textarea[name=narrativeRules]').count()
    assert b.locator('[data-regulation-text]').inner_text()==written
    assert b'Regola A' in export_pdf(b,'Esporta PDF regolamento V1','regolamento-')
    b.get_by_role('button',name='Incontri',exact=True).click()
    print('RANKING CONFIG UI PASSED: admin publish, other account read-only',flush=True)
    originalA=a.evaluate('cid=>test.roster(cid)',cid);originalB=b.evaluate('cid=>test.roster(cid)',cid)
    # 24.12B: home, persistent navigation, read-only own company, no mutation.
    for pg,original in ((a,originalA),(b,originalB)):
      pg.get_by_role('button',name='La mia compagnia',exact=True).click()
      pg.locator('.cp-company-summary').wait_for()
      assert original['name'] in pg.locator('.cp-company-summary').inner_text()
      assert pg.locator('[data-cloud=section][data-id=company]').get_attribute('aria-current')=='page'
      assert pg.locator('.cp-roster-unit').count()==sum(bool(u['model']) for u in original['data']['h']+original['data']['t'])
      assert not pg.locator('#bcCampaignPreview main form').count()
      pg.get_by_role('button',name='Apri schede complete',exact=True).click()
      inspect=pg.frame_locator('#bcCampaignPreview iframe')
      inspect.get_by_text('Schede originali ·',exact=False).wait_for()
      inspect.locator('.bc-roster-heroes .card').first.wait_for()
      assert inspect.locator('.bc-roster-heroes .card').count()==sum(bool(u['model']) for u in original['data']['h'])
      assert inspect.locator('.bc-roster-heroes .card .st').count()>0
      child=pg.locator('#bcCampaignPreview iframe').element_handle().content_frame()
      assert child.evaluate("origin==='null' && !document.querySelector('#nav').offsetWidth && !document.querySelector('#app input[data-p]:not([readonly]):not([disabled])')")
      inspect.get_by_role('button',name='Truppe',exact=True).click()
      inspect.locator('.bc-roster-troops .card').first.wait_for()
      assert inspect.locator('.bc-roster-troops .card').count()==sum(bool(u['model']) for u in original['data']['t'])
      inspect.locator('.bc-roster-troops .card details summary').first.click()
      assert inspect.locator('.bc-roster-troops .card details').first.get_attribute('open') is not None
      assert child.evaluate("Array.from(document.querySelectorAll('#app select')).every(e=>e.disabled)")
      inspect.get_by_role('button',name='Panoramica',exact=True).click()
      inspect.locator('.bc-overview-layout').wait_for()
      inspect.get_by_role('button',name='Storico',exact=True).click()
      inspect.locator('.bc-history-layout').wait_for()
      pg.get_by_role('button',name='Torna alla compagnia',exact=True).click()
      pg.locator('.cp-company-summary').wait_for()
      assert pg.evaluate('cid=>test.roster(cid)',cid)==original
      print('CAMPAIGN ORIGINAL CARDS INSPECTION PASSED',flush=True)
      if pg is a:
        pg.get_by_role('button',name='Modifica equipaggiamento',exact=True).click()
        edit=pg.frame_locator('#bcCampaignPreview iframe')
        edit.get_by_text('Modifica equipaggiamento',exact=False).wait_for()
        edit.locator('details[data-k="h.0.aw"] summary').click()
        gear=edit.locator('select[data-p="h.0.g.aw.0"]')
        assert gear.is_enabled()
        assert edit.locator('input[data-p="h.0.name"]').get_attribute('readonly') is not None
        gear.select_option('Spear')
        edit.get_by_role('button',name='Annulla',exact=True).click()
        assert gear.input_value()=='' and pg.evaluate('test.gearCalls()')==0
        gear.select_option('Spear')
        edit.get_by_role('button',name='Conferma · 1 oro',exact=True).click()
        edit.get_by_text('Salvato · Revisione',exact=False).wait_for()
        assert gear.input_value()=='Spear' and pg.evaluate('test.gearCalls()')==1
        if not gear.is_visible(): edit.locator('details[data-k="h.0.aw"] summary').click()
        gear.select_option('')
        edit.get_by_role('button',name='Conferma',exact=True).click()
        edit.get_by_role('dialog').get_by_text('Conflitto simulato.',exact=True).wait_for()
        assert gear.is_disabled() and gear.input_value()=='Spear'
        edit.get_by_role('button',name='OK',exact=True).click()
        pg.get_by_role('button',name='Torna alla compagnia',exact=True).click()
        pg.locator('.cp-company-summary').wait_for()
        assert pg.evaluate('cid=>test.roster(cid)',cid)==original
        print('CAMPAIGN GEAR CARD BRIDGE PASSED: cancel, simulated receipt, conflict, readonly fields, canonical emulator untouched',flush=True)
      assert pg.evaluate("()=>document.querySelector('#bcCampaignPreview').scrollWidth<=document.querySelector('#bcCampaignPreview').clientWidth+1")
      pg.get_by_role('button',name='Storico della compagnia',exact=True).click()
      pg.get_by_role('heading',name='Storico della compagnia',exact=True).wait_for()
      pg.get_by_role('button',name='Torna alla campagna',exact=True).click()
      pg.locator('.cp-company-summary').wait_for()
      pg.get_by_role('button',name='Torna alle campagne',exact=True).click()
      card=pg.locator('[data-campaign-card="'+cid+'"]')
      pg.locator('[data-campaign-group=other] summary').wait_for()
      assert pg.locator('[data-campaign-group=other]').get_attribute('open') is None
      assert pg.locator('[data-campaign-group=archive]').get_attribute('open') is None
      assert pg.locator('[data-campaign-group=active] [data-campaign-status]:not([data-campaign-status=active])').count()==0
      assert not card.is_visible()
      pg.locator('[data-campaign-group=other] summary').click()
      card.wait_for()
      pg.wait_for_function("Array.from(document.querySelectorAll('#bcCampaignPreview main img')).every(e=>e.complete && e.naturalWidth>0)")
      assert card.locator('.cp-cover img').evaluate("(e)=>e.complete && e.naturalWidth>0 && e.getAttribute('src')==='assets/images/campaign/cover.jpg'")
      assert pg.locator('.cp-home-actions .cp-plaque img').count()==3
      assert pg.locator('#bcCampaignPreview').evaluate("e=>getComputedStyle(e).colorScheme==='dark' && getComputedStyle(e).backgroundImage!=='none' && getComputedStyle(e.querySelector('.cp-home-actions')).backgroundImage!=='none'")
      assert pg.locator('#bcCampaignPreview > header [data-cloud=close]').get_attribute('aria-label')=='Uscita modalità campagna'
      assert pg.locator('#bcCampaignPreview > header .cp-exit').evaluate("""b=>{const s=getComputedStyle(b);return !b.querySelector('img')&&!b.classList.contains('cp-plaque')&&b.textContent==='Uscita modalità campagna'&&s.backgroundImage.includes('255, 241, 188')&&s.fontFamily.includes('Georgia')&&s.fontVariantCaps==='small-caps'&&s.boxShadow!=='none'}""")
      assert pg.locator('.cp-home-actions .cp-plaque span').evaluate_all("spans=>spans.every(s=>s.scrollHeight<=s.clientHeight+1 && s.scrollWidth<=s.clientWidth+1)")
      assert pg.locator('.cp-home-actions .cp-plaque img').evaluate_all('(imgs)=>imgs.every(e=>e.complete && e.naturalWidth>0)')
      if pg==a: check_reflow(pg,'home campagne')
      card.get_by_role('button',name='Apri campagna',exact=True).click()
      pg.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
      pg.wait_for_function("Array.from(document.querySelectorAll('#bcCampaignPreview > nav .cp-plaque img')).every(e=>e.complete && e.naturalWidth>0)")
      assert pg.locator('#bcCampaignPreview > nav .cp-plaque:not([hidden])').count()==(8 if pg==a else 7)
      assert pg.locator('#bcCampaignPreview > nav [data-cloud=list] img').evaluate("(e)=>e.complete && e.naturalWidth>0 && e.getAttribute('src')==='assets/images/campaign/return-campaigns.jpg'")
      assert pg.locator('#bcCampaignPreview > nav [data-cloud=list]').get_attribute('aria-label')=='Torna alle campagne'
      assert pg.locator('#bcCampaignPreview > main [data-cloud=list]').count()==0
      assert pg.locator('#bcCampaignPreview').evaluate("e=>getComputedStyle(e).colorScheme==='dark' && getComputedStyle(e.querySelector('header')).backgroundImage!=='none' && getComputedStyle(e.querySelector('nav')).backgroundImage!=='none'")
      assert pg.locator('#bcCampaignPreview > nav .cp-plaque span').evaluate_all("spans=>spans.every(s=>s.parentElement.hidden || (s.scrollHeight<=s.clientHeight+1 && s.scrollWidth<=s.clientWidth+1))")
      assert pg.locator('#bcCampaignPreview > nav').evaluate("n=>getComputedStyle(n).flexWrap==='nowrap' && new Set([...n.querySelectorAll('button:not([hidden])')].map(e=>Math.round(e.getBoundingClientRect().top))).size===1")
      assert pg.get_by_role('button',name='Aggiorna',exact=True).count()==0
      if pg==a:
        check_reflow(pg,'panoramica')
        assert pg.locator('#bcCampaignPreview header button.cp-primary').first.evaluate("""b=>{const s=getComputedStyle(b);return s.backgroundImage.includes('255, 241, 188')&&s.backgroundImage.includes('181, 138, 55')&&s.fontFamily.includes('Georgia')&&s.boxShadow!=='none'}""")
        assert pg.locator('#bcCampaignPreview main button:not(.cp-primary)').first.evaluate("""b=>{const s=getComputedStyle(b);return s.backgroundImage.includes('32, 41, 54')&&s.boxShadow!=='none'}""")
      if pg.viewport_size['width']<500:
        assert pg.locator('#bcCampaignPreview > nav').evaluate("n=>n.scrollWidth>n.clientWidth")
      if pg==b:
        assert not pg.get_by_role('button',name='Gestisci campagna',exact=True).count()
        assert not pg.locator('.cp-company-summary').count()
        pg.wait_for_function("document.querySelector('.cp-campaign-intro img')?.complete && document.querySelector('.cp-campaign-intro img')?.naturalWidth>0")
        pg.locator('[data-cloud=section][data-id=battles]').click()
        pg.get_by_role('button',name='Amichevole offline').wait_for()
        assert pg.evaluate('cid=>test.roster(cid)',cid)==original
        continue
      pg.locator('#bcCampaignPreview > nav [data-cloud=section][data-id=manage]').click()
      pg.locator('.cp-admin-layout').wait_for()
      assert not pg.locator('[data-cloud=enroll]').count()
      assert pg.locator('.cp-admin-layout').evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length") == (1 if pg.viewport_size['width']<761 else 2)
      pg.wait_for_function("Array.from(document.querySelectorAll('.cp-admin-tile img')).every(e=>e.complete && e.naturalWidth>0)")
      assert pg.locator('.cp-admin-layout').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
      if pg==a: check_reflow(pg,'gestione')
      assert pg.locator('.cp-admin-fold[open]:not(.cp-admin-critical)').count()==0
      assert pg.locator('.cp-admin-critical[open]').count()==1
      assert pg.locator('.cp-admin-member').count()>=2
      assert pg.locator('.cp-admin-layout [data-cloud=invite]').count()==(1 if pg==a else 0)
      assert pg.locator('.cp-admin-layout [data-cloud=normalClose]').count()==(1 if pg==a else 0)
      if pg.viewport_size['width']<500:
        assert pg.locator('#bcCampaignPreview > nav').evaluate("n=>{const a=n.querySelector('[aria-current=page]').getBoundingClientRect(),b=n.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1}")
      if pg==a:
        # Keyboard activation must retain navigation focus after asynchronous
        # disable/enable, and the focus ring must remain visible.
        key=pg.locator('#bcCampaignPreview > nav [data-cloud=section][data-id=overview]')
        pg.keyboard.press('Tab')
        key.focus()
        key.press('Enter')
        pg.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
        pg.locator('#bcCampaignPreview[aria-busy=true]').wait_for(state='detached')
        assert key.evaluate("e=>document.activeElement===e&&getComputedStyle(e).outlineStyle!=='none'")
        pg.emulate_media(reduced_motion='reduce')
        assert key.evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
        pg.emulate_media(reduced_motion='no-preference')
      else:
        pg.locator('#bcCampaignPreview > nav [data-cloud=section][data-id=overview]').click()
        pg.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
      pg.wait_for_function("document.querySelector('.cp-campaign-intro img')?.complete && document.querySelector('.cp-campaign-intro img')?.naturalWidth>0")
      pg.locator('[data-cloud=section][data-id=battles]').click()
      pg.get_by_role('button',name='Amichevole offline').wait_for()
      assert pg.evaluate('cid=>test.roster(cid)',cid)==original
    print('CAMPAIGN HOME AND OWN ROSTER UI PASSED: both clients, navigation, cover, read-only roster and no mutation',flush=True)
    # Activate the free campaign and agree an appointment independently of friendly mode.
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Avvia campagna').click()
    a.get_by_role('button',name='Incontri',exact=True).click()
    b.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    a.get_by_role('button',name='Proponi incontro').click()
    # Random draw at submission; both clients see the same proposal, prior to agreement.
    assert not a.locator('[data-draw-group]').is_visible()
    a.locator('form[data-cloud-form=official] select[name=scenarioIndex]').select_option('random')
    a.locator('select[name=drawGroup]').select_option('table2')
    assert 'Relic of Ages Past' in a.locator('[data-draw-group-summary]').inner_text()
    a.locator('select[name=drawGroup]').select_option('custom')
    a.locator('form[data-cloud-form=official] button').click()
    a.locator('[role=alert]').filter(has_text='Seleziona almeno uno scenario valido per il gruppo di sorteggio.').wait_for()
    a.locator('input[name=drawMember][value="7"]').check()
    a.locator('input[name=drawMember][value="12"]').check()
    assert a.locator('[data-draw-count]').inner_text()=='Scenari selezionati: 2'
    a.locator('form[data-cloud-form=official] button').click()
    sent=a.locator('[data-official] article').filter(has_text='Inviato · In attesa')
    received=b.locator('[data-official] article').filter(has_text='Ricevuto · In attesa')
    sent.get_by_text('Scenario concordato:',exact=False).wait_for()
    received.get_by_text('Scenario concordato:',exact=False).wait_for()
    assert sent.get_by_text('Scenario concordato:',exact=False).inner_text()==received.get_by_text('Scenario concordato:',exact=False).inner_text()
    assert sent.get_by_text('Scenario concordato:',exact=False).inner_text() in ['Scenario concordato: Relic of Ages Past','Scenario concordato: Scavenge the Battlefield']
    assert a.locator('[data-scenario-draw]').inner_text()=='Sorteggio dal gruppo: 2 scenari.'
    print('CUSTOM STANDARD DRAW GROUP PASSED: empty rejected, selected subset and shared proposal',flush=True)
    received.get_by_role('button',name='Rifiuta',exact=True).click()
    a.locator('[data-official]').get_by_text('Inviato · Rifiutato').wait_for()
    b.locator('[data-official]').get_by_text('Ricevuto · Rifiutato').wait_for()
    print('RANDOM STANDARD SCENARIO PROPOSAL PASSED: both clients see same draw and recipient may decline',flush=True)
    a.get_by_role('button',name='Proponi incontro').click()
    a.locator('input[name=scheduledAt]').fill((datetime.now()+timedelta(days=1)).strftime('%Y-%m-%dT%H:%M'))
    a.locator('form[data-cloud-form=official] select[name=scenarioIndex]').select_option('1')
    a.locator('form[data-cloud-form=official] button').click()
    a.locator('[data-official]').get_by_text('Inviato · In attesa').wait_for()
    b.locator('[data-official]').get_by_role('button',name='Accetta',exact=True).click()
    a.locator('[data-official]').get_by_text('Inviato · Concordato').wait_for()
    b.locator('[data-official]').get_by_text('Ricevuto · Concordato').wait_for()
    assert a.evaluate('cid=>test.roster(cid)',cid)==originalA
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    print('OFFICIAL APPOINTMENT PASSED: two browser clients, rosters unchanged',flush=True)
    officialA=a.locator('[data-official]');officialB=b.locator('[data-official]')
    officialA.get_by_role('button',name='Prepara battaglia (impegna compagnie)',exact=True).click()
    officialA.get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    officialB.get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    a.get_by_text('Regolamento campagna: Versione 1',exact=True).wait_for()
    b.get_by_text('Regolamento campagna: Versione 1',exact=True).wait_for()
    # Publish a new narrative with identical scoring, after reservation. Both players keep the original snapshot.
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Regolamento campagna',exact=True).click()
    a.locator('textarea[name=narrativeRules]').fill('Regola B — nuova versione')
    a.locator('select[name=scenarioPreferenceMode]').select_option('random-unique')
    a.get_by_text('Gruppo di scenari standard',exact=True).click()
    for i in range(7,19):
      a.locator(f'input[name=preferenceMember][value="{i}"]').uncheck()
    a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').check()
    a.get_by_role('button',name='Pubblica regolamento campagna').click()
    a.get_by_text('Versione 2 pubblicata.',exact=True).wait_for()
    assert a.locator('[data-regulation-text]').first.inner_text()=='Regola B — nuova versione'
    history=a.locator('.cp-rule-history')
    assert history.get_attribute('open') is None
    assert not a.locator('.cp-rule-history [data-cloud=regulationPdf]').is_visible()
    history.locator(':scope > summary').click()
    assert a.locator('.cp-rule-history [data-cloud=regulationPdf]').is_visible()
    old_pdf=export_pdf(a,'Esporta PDF regolamento V1','regolamento-')
    new_pdf=export_pdf(a,'Esporta PDF regolamento V2','regolamento-')
    assert b'Regola A' in old_pdf and b'Regola B' not in old_pdf
    assert b'Regola B' in new_pdf and b'Regola A' not in new_pdf
    a.get_by_role('button',name='Incontri',exact=True).click()
    b.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    for pg in (a,b):
      pg.get_by_text('Regolamento campagna: Versione 1',exact=True).wait_for()
      pg.get_by_text('Regole narrative della prenotazione',exact=True).click()
      assert pg.locator('[data-reservation-regulation]').inner_text()==written
    # Each player downloads their own reserved roster before disconnecting.
    for pg in (a,b):
      pg.get_by_role('button',name='Prepara per offline',exact=True).click()
      pg.get_by_role('heading',name='Incontri offline preparati').wait_for()
      pg.context.set_offline(True)
      pg.get_by_role('button',name='Consulta copia').click()
      pg.get_by_text('Copia prenotata · Non convalidata online',exact=True).wait_for()
      assert pg.get_by_role('heading',name='La tua compagnia',exact=True).is_visible()
      assert pg.locator('[data-offline-regulation]').inner_text()==written
      assert pg.locator('[data-offline-scenario]').inner_text()=='Scenario concordato: Chance Encounter'
      assert not pg.locator('[data-offline-regulation] img').count()
      assert not pg.locator('#app').is_visible()
      # The harness has no production service worker; fetch only the local static
      # shell first, then disconnect before any play or checkpoint.
      pg.context.set_offline(False)
      pg.get_by_role('button',name='Apri battaglia offline / Riprendi bozza').click()
      offline_frame=pg.frame_locator('#bcCampaignOffline iframe')
      offline_frame.get_by_text('Bozza ufficiale offline ·',exact=False).wait_for()
      offline_frame.get_by_text('Bozza locale salvata',exact=False).wait_for()
      pg.context.set_offline(True)
      child=pg.locator('#bcCampaignOffline iframe').element_handle().content_frame()
      assert child.evaluate("origin==='null'")
      child.evaluate("S.adv={kind:'none',opp:BCCampaignOfflineOpponentRating,mine:rH()+rT()+rW(),diff:0}")
      offline_frame.locator('#tgo').click()
      assert offline_frame.locator('#bcScenarioSelect').is_disabled()
      assert offline_frame.locator('#bcScenarioSelect').input_value()=='Chance Encounter'
      assert not offline_frame.locator('[data-a=skip]').count()
      assert not offline_frame.locator('#bcScenarioTable').count()
      offline_frame.get_by_role('button',name='Inizia battaglia',exact=True).click()
      assert child.evaluate("S.adv.scenarioChosen && S.adv.scenario==='Chance Encounter'")
      child.evaluate("S.sc=[2,3];save()")
      offline_frame.get_by_text('Bozza locale salvata',exact=False).wait_for()
      pg.get_by_role('button',name='Esci e salva').click()
      pg.get_by_text('Copia prenotata · Non convalidata online',exact=True).wait_for()
      pg.context.set_offline(False)
      pg.get_by_role('button',name='Apri battaglia offline / Riprendi bozza').click()
      offline_frame.get_by_text('Bozza ufficiale offline ·',exact=False).wait_for()
      child=pg.locator('#bcCampaignOffline iframe').element_handle().content_frame()
      assert child.evaluate('S.sc')==[2,3]
      assert child.evaluate("S.adv.scenarioChosen && S.adv.scenario==='Chance Encounter'")
      pg.get_by_role('button',name='Esci e salva').click()
      pg.get_by_text('Copia prenotata · Non convalidata online',exact=True).wait_for()
      pg.get_by_role('button',name='Torna alle armate').click()
      pg.wait_for_function('test.ready()')
      pg.locator('#campaign-menu').click()
      pg.locator('[data-campaign-group=active]').get_by_role('button',name='Apri campagna').click()
      pg.get_by_role('button',name='Incontri',exact=True).click()
      pg.locator('[data-official]').get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    assert a.evaluate('cid=>test.roster(cid)',cid)==originalA
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    print('OFFLINE CHECKPOINT PASSED: two isolated clients, saved and restored score, cloud rosters unchanged',flush=True)
    print('OFFLINE PREPARATION PASSED: own copies, offline consultation, independent locks',flush=True)
    # Simulate the already-tested end of the local engine using its checkpoint
    # format; exercise the real synchronization UI against the emulator.
    a.evaluate("""()=>{
      const store=BCCampaignOffline.createStore(localStorage,Object.keys(localStorage).find(k=>k.startsWith('bc.campaign.offline.prep.v1/')).split('/')[1]);
      const p=store.list().rows[0],d=store.draft(p).db;
      d.list[0].data.campaignHistory=[{id:'offline-'+p.id,scenario:p.scenarioName,score:[5,3],result:'w',units:[],xp:0,influence:0}];
      store.writer(p)(d,{rating:p.own.rating,ready:true});
    }""")
    a.get_by_role('button',name='Convalida bozza offline').click()
    a.get_by_text('Risultato della bozza locale',exact=True).wait_for()
    a.locator('form[data-cloud-form=offlineDeclare] input').check()
    a.get_by_role('button',name='Dichiara e conferma risultato').click()
    a.get_by_role('button',name='Ritira dichiarazione').wait_for()
    b.get_by_text('L’avversario ha dichiarato il risultato offline',exact=True).wait_for()
    a.locator('form[data-cloud-form=offlineWithdraw] input').check()
    a.get_by_role('button',name='Ritira dichiarazione').click()
    a.get_by_role('button',name='Dichiara e conferma risultato').wait_for()
    a.get_by_role('button',name='Torna alle battaglie').click()
    a.get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    print('OFFLINE CONSENT UI PASSED: declaration, opponent visibility, withdrawal',flush=True)
    b.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    officialB.get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    officialA.get_by_role('button',name='Richiedi annullamento').click()
    officialA.get_by_text('Annullamento richiesto · In attesa dell’avversario',exact=True).wait_for()
    officialB.get_by_role('button',name='Conferma annullamento').click()
    for pg in (a,b):
      pg.locator('[data-official]').get_by_text('Battaglia annullata da entrambi · Compagnie liberate',exact=True).wait_for()
    assert a.evaluate('cid=>test.roster(cid)',cid)==originalA
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    print('OFFICIAL RESERVATION PASSED: shared lock, re-entry, consensual release',flush=True)

    # First verify actual offline entry and disposal from a cloud roster.
    # Simulate the reported transient 404 for the sandbox script; the fallback
    # must retrieve the real asset without clearing data or disabling offline.
    failures=[]
    def transient(route):
      if '?' not in route.request.url and not failures:
        failures.append(route.request.url);route.fulfill(status=404,body='not found')
      else: route.continue_()
    a.route('**/js/campaign-friendly.js*',transient)
    a.get_by_role('button',name='Amichevole offline').click()
    a.frame_locator('#bcCampaignPreview iframe').get_by_text('Copia TEMPORANEA',exact=False).wait_for()
    assert len(failures)==1
    a.unroute('**/js/campaign-friendly.js*',transient)
    def assert_full_game(pg):
      frame=pg.locator('#bcCampaignPreview iframe')
      assert frame.get_attribute('sandbox')=='allow-scripts'
      bounds=frame.bounding_box()
      vp=pg.viewport_size
      assert bounds['x']<=2 and bounds['width']>=vp['width']-3
      assert bounds['height']>=vp['height']-90, (bounds,vp)
      assert pg.evaluate("document.querySelector('#bcCampaignPreview > main').scrollHeight <= document.querySelector('#bcCampaignPreview > main').clientHeight + 2")
      assert not pg.locator('#bcCampaignPreview > nav').is_visible()
      child=frame.element_handle().content_frame()
      assert child.evaluate("origin==='null'")
      labels=child.evaluate("Array.from(document.querySelectorAll('#nav > button')).filter(b=>b.offsetWidth>0).map(b=>{const span=b.querySelector(':scope > span:not(.bat-lupo)');return {label:span?.textContent.trim(),width:span?.getBoundingClientRect().width,height:span?.getBoundingClientRect().height,clip:span&&getComputedStyle(span).clipPath}})")
      print('VISIBLE BATTLE NAV',labels,flush=True)
      assert len(labels)==4 and all(x['label'] and x['width']>10 and x['height']>8 and x['clip']=='none' for x in labels)
    assert_full_game(a)
    a.get_by_role('button',name='Termina e scarta copia').click()
    a.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    a.get_by_role('button',name='Invita a un’amichevole').click()
    b.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    b.get_by_role('button',name='Accetta',exact=True).click()
    a.get_by_role('button',name='Apri stanza').click()
    b.get_by_role('button',name='Entra nella stanza').click()
    fa=a.frame_locator('#bcCampaignPreview iframe');fb=b.frame_locator('#bcCampaignPreview iframe')
    for pg in (a,b):
      pg.frame_locator('#bcCampaignPreview iframe').get_by_text('Copia TEMPORANEA',exact=False).wait_for()
      assert_full_game(pg)
    for f in (fa,fb):
      f.locator('#friendly-status').wait_for()
      print('status:',f.locator('#friendly-status').inner_text(),flush=True)
    def click(f,act):
      f.locator('[data-bc-lobby="'+act+'"]').first.click(timeout=10000)
    def rating_choice():
      a.wait_for_function('test.state()?.setup?.id')
      b.wait_for_function('test.state()?.setup?.id')
      summary=a.evaluate('()=>[test.state().hostCompany,test.state().guestCompany]')
      diff=abs(summary[0]['rating']-summary[1]['rating'])
      if diff<15:
        click(fa,'adv:none');return
      low=0 if summary[0]['rating']<summary[1]['rating'] else 1
      f=fa if low==0 else fb
      use_wd=not summary[low]['hasWanderer'] and diff>=70 and (diff-70)%15<diff%15
      if use_wd:
        click(f,'adv:plus:wd');f.locator('#bcRatingWanderer').select_option(index=1)
      for _ in range((diff-(70 if use_wd else 0))//15):
        click(f,'adv:plus:infl')
      click(f,'adv:confirm')
    def assert_battle_navigation(f, running=False, score=None):
      def return_to_battle():
        f.locator('#nav [data-tab="bat"]').click()
        f.locator('[data-bc-lobby-panel]').wait_for()
        assert f.locator('#gcmenu').count()==0
        assert f.locator('#nav [data-tab="bat"]').get_attribute('aria-current')=='page'
        assert f.locator('#nav [data-tab="bat"]').get_attribute('aria-haspopup') is None
        assert not f.locator('[data-bc-lobby="leave-room"]').count()
        if running:
          assert '✓ MVP:' in f.locator('[data-bc-mvp-status]').inner_text()
          assert f.locator('[data-bc-online-criterion="0"]').input_value()==score
      f.locator('[data-bc-lobby-panel]').wait_for()
      for target in ('sum','hist'):
        f.locator('#nav [data-tab="'+target+'"]').click()
        assert f.locator('[data-bc-lobby-panel]').count()==0
        return_to_battle()
      for target, tab_id in (('Eroi','h'),('Truppe','t')):
        f.locator('#gcbtn').click()
        f.locator('#gcmenu').get_by_role('button',name=target,exact=True).click()
        assert f.locator('#nav [data-tab="'+tab_id+'"]').get_attribute('aria-current')=='page'
        assert f.locator('[data-bc-lobby-panel]').count()==0
        return_to_battle()
      print('CAMPAIGN NAVIGATION PASSED:', 'match with preserved MVP and score' if running else 'lobby',flush=True)
    a.wait_for_function('test.state()?.connected && test.state()?.hostOnline && test.state()?.guestOnline')
    b.wait_for_function('test.state()?.connected && test.state()?.hostOnline && test.state()?.guestOnline')
    for pg in (a,b):
      frame=pg.locator('#bcCampaignPreview iframe').element_handle().content_frame()
      print('state',pg.evaluate('test.state()'),flush=True)
      print('engine',frame.evaluate('({name:army().name, faction:bc().name,rating:rH()+rT()+rW(),wanderer:!!S.wand,lobby:BCLobby.isActive(),scenarios:!!window.BCScenarios,ratingApi:!!window.BCBattleRating})'),flush=True)
      print('frame text',frame.locator('body').inner_text()[:1800],flush=True)
    click(fa,'prepare');rating_choice()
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
    assert_battle_navigation(fa,True,'5')
    assert_battle_navigation(fb,True,'3')
    try:
      click(fa,'match:finish')
      b.wait_for_function('test.state()?.match?.finish?.host',timeout=10000)
      click(fb,'match:finish')
      a.wait_for_function('test.state()?.match?.finish?.guest',timeout=10000)
      # Activate the actual enabled DOM button in the opaque iframe, not the
      # transport directly. The nested scrolling viewport can drop Playwright's
      # physical mouse click during a live repaint; the device test covers touch.
      fa.get_by_role('button',name='Registra nella copia temporanea').wait_for()
      fa.get_by_role('button',name='Registra nella copia temporanea').evaluate('(el)=>{if(el.disabled)throw Error("Disabled result button");el.click()}')
      b.wait_for_function('test.state()?.match?.applied?.host',timeout=20000)
      fb.get_by_role('button',name='Registra nella copia temporanea').wait_for()
      fb.get_by_role('button',name='Registra nella copia temporanea').evaluate('(el)=>{if(el.disabled)throw Error("Disabled result button");el.click()}')
      a.wait_for_function('test.state()?.match?.applied?.guest',timeout=20000)
      a.wait_for_function('test.state()?.closed===true',timeout=15000)
      b.wait_for_function('test.state()?.closed===true',timeout=15000)
    except Exception:
      for pg in (a,b):
        print('FINAL STATE',pg.evaluate('test.state()'),flush=True)
        frame=pg.locator('#bcCampaignPreview iframe').element_handle().content_frame()
        print('FINAL TEXT',frame.locator('body').inner_text()[-5000:],flush=True)
        print('FINAL HISTORY',frame.evaluate('S.campaignHistory'),flush=True)
      raise
    for page in (a,b):
      frame=page.locator('#bcCampaignPreview iframe').element_handle().content_frame()
      print('temporary history:',frame.evaluate('S.campaignHistory'),flush=True)
      assert len(frame.evaluate('S.campaignHistory'))==1
    assert a.evaluate('cid=>test.roster(cid)',cid)==originalA
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    for pg in (a,b):
      pg.get_by_role('button',name='Termina e scarta copia').click()
      pg.get_by_role('button',name='Invita a un’amichevole').wait_for()
      assert pg.get_by_role('button',name='Incontri',exact=True).is_visible()
    # Actual official UI, separately from the already-tested friendly room.
    a.get_by_role('button',name='Proponi incontro').click()
    a.locator('form[data-cloud-form=official] select[name=scenarioIndex]').select_option('1')
    a.locator('form[data-cloud-form=official] button').click()
    b.locator('[data-official]').get_by_role('button',name='Accetta',exact=True).click()
    a.locator('[data-official]').get_by_role('button',name='Prepara battaglia (impegna compagnie)',exact=True).click()
    a.get_by_role('button',name='Apri battaglia ufficiale').click()
    b.get_by_role('button',name='Entra nella battaglia ufficiale').click()
    fa=a.frame_locator('#bcCampaignPreview iframe');fb=b.frame_locator('#bcCampaignPreview iframe')
    for pg in (a,b):
      pg.frame_locator('#bcCampaignPreview iframe').get_by_text('Battaglia ufficiale · ',exact=False).wait_for()
      assert_full_game(pg)
      pg.wait_for_function('test.state()?.connected && test.state()?.hostOnline && test.state()?.guestOnline')
    assert_battle_navigation(fa)
    assert_battle_navigation(fb)
    click(fa,'prepare');rating_choice()
    fa.locator('[data-bc-lobby="scenario:assigned"]').wait_for()
    assert not fa.locator('#bcSetupScenario').count()
    assert not fa.locator('[data-bc-lobby="scenario:random"]').count()
    click(fa,'scenario:assigned')
    click(fa,'ready');click(fb,'ready');click(fa,'match:start')
    fa.locator('[data-bc-online-criterion="0"]').select_option('5')
    fb.locator('[data-bc-online-criterion="0"]').select_option('3')
    for f in (fa,fb):
      mvp=f.locator('[data-bx="h.0.3"]').first
      mvp.evaluate('(el)=>{el.closest("details").open=true;el.click()}')
      assert '✓ MVP:' in f.locator('[data-bc-mvp-status]').inner_text()
    assert_battle_navigation(fa,True,'5')
    assert_battle_navigation(fb,True,'3')
    a.wait_for_function("Object.keys(localStorage).some(k=>k.startsWith('bc.campaign.official.draft.v1/'))")
    a.get_by_role('button',name='Esci e torna alle battaglie').click()
    a.get_by_role('button',name='Entra nella battaglia ufficiale').click()
    fa=a.frame_locator('#bcCampaignPreview iframe')
    fa.get_by_text('✓ MVP:',exact=False).wait_for()
    a.wait_for_function('test.state()?.connected && test.state()?.guestOnline')
    click(fa,'match:finish')
    b.wait_for_function('test.state()?.match?.finish?.host')
    click(fb,'match:finish')
    for f in (fa,fb):
      f.get_by_role('heading',name='Risultato confermato da entrambi').wait_for()
      assert not f.get_by_role('button',name='Registra nella copia temporanea').count()
      assert not f.get_by_role('button',name='Chiudi stanza').count()
    a.get_by_role('button',name='Esci e torna alle battaglie').click()
    a.get_by_role('button',name='Classifica',exact=True).click()
    a.get_by_role('heading',name='Classifica attiva').wait_for()
    a.get_by_text('Risultati ufficiali definitivi (1)',exact=True).wait_for()
    a.get_by_text('PV 5 – 3 · Punti campagna 3 – 1',exact=True).wait_for()
    a.get_by_role('heading',name='Statistiche individuali').wait_for()
    a.get_by_role('heading',name='Albo d’onore').wait_for()
    a.get_by_text('Più vittorie',exact=True).wait_for()
    a.get_by_text('PV segnati 5 · PV subiti 3 · Differenza 2',exact=True).wait_for()
    mov=a.locator('form[data-cloud-form=rankingAdjustment]')
    mov.locator('select[name=player]').select_option(bu)
    mov.locator('input[name=points]').fill('2')
    mov.locator('input[name=reason]').fill('Bonus collaudo grafico')
    mov.locator('input[name=confirm]').check()
    mov.get_by_role('button',name='Registra movimento').click()
    a.get_by_text('Bonus collaudo grafico',exact=True).wait_for()
    a.get_by_text('Totale punti campagna 1 · Bonus/penalità +2',exact=False).wait_for()
    mov.locator('select[name=player]').select_option(au)
    mov.locator('input[name=points]').fill('4')
    mov.locator('input[name=reason]').fill('Proposta propria')
    mov.locator('input[name=confirm]').check()
    mov.get_by_role('button',name='Registra movimento').click()
    a.get_by_text('Proposta propria',exact=True).wait_for()
    a.get_by_text('In attesa di approvazione',exact=False).wait_for()
    assert not a.locator('form[data-cloud-form=rankingDecision]').count()
    a.get_by_text('PV 5 – 3 · Punti campagna 3 – 1',exact=True).wait_for()

    rank_pdf=export_pdf(a,'Esporta PDF classifica','classifica-')
    assert b'Classifica attiva' in rank_pdf and b'Fuori classifica' in rank_pdf
    assert b'Proposta propria' not in rank_pdf
    # Chronicle projection before any progression: authoritative result, not private draft.
    a.get_by_role('button',name='Cronache',exact=True).click()
    a.get_by_role('heading',name='Diario di gioco').wait_for()
    def check_feed(pg):
      layout=pg.locator('.cp-feed-layout')
      assert layout.evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length") == (1 if pg.viewport_size['width']<761 else 2)
      assert layout.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
      pg.wait_for_function("()=>[...document.querySelectorAll('.cp-feed-card img')].every(e=>e.complete&&e.naturalWidth>0)")
    check_feed(a)
    check_reflow(a,'cronache')
    assert a.locator('[data-cloud=chronicleView][data-id=game]').get_attribute('aria-pressed')=='true'
    assert a.locator('[data-chronicle-event]').evaluate_all("els=>els.every((e,i)=>!i||Number(els[i-1].dataset.eventAt)>=Number(e.dataset.eventAt))")
    a.locator('[data-chronicle-event=result]').get_by_text('PV 5 – 3 · Punti campagna 3 – 1 · Online',exact=True).wait_for()
    assert a.locator('[data-chronicle-event=adjustment]').count()==1
    assert not a.get_by_text('Proposta propria',exact=True).count()
    a.get_by_text('Scrivi resoconto narrativo',exact=True).click()
    nf=a.locator('form[data-cloud-form=narrative]')
    nf.locator('textarea').fill('<b>Il ponte resistette.</b>')
    nf.locator('input[name=confirm]').check()
    nf.get_by_role('button',name='Pubblica resoconto').click()
    a.locator('[data-chronicle-event=narrative]').get_by_text('<b>Il ponte resistette.</b>',exact=True).wait_for()
    assert not a.locator('[data-chronicle-event=narrative] b').count()
    assert not a.locator('form[data-cloud-form=narrative]').count()
    diary_pdf=export_pdf(a,'Esporta PDF cronache','cronache-diario-')
    assert b'Il ponte resistette.' in diary_pdf and b'Risultato ufficiale' in diary_pdf
    assert b'Proposta propria' not in diary_pdf
    a.get_by_text('Pubblica evento narrativo',exact=True).click()
    sf=a.locator('form[data-cloud-form=storyEvent]')
    sf.locator('textarea').fill('<b>Evento collaudo grafico</b>')
    sf.locator('select[name=adjustment]').select_option(index=1)
    sf.locator('input[name=confirm]').check()
    sf.get_by_role('button',name='Pubblica evento').click()
    story=a.locator('[data-chronicle-event=story]')
    story.get_by_text('<b>Evento collaudo grafico</b>',exact=True).wait_for()
    assert not story.locator('b').count()
    story.get_by_text('Rettifica già approvata',exact=False).wait_for()
    assert a.locator('[data-chronicle-event=adjustment]').count()==1
    story_pdf=export_pdf(a,'Esporta PDF cronache','cronache-diario-')
    assert b'Evento collaudo grafico' in story_pdf
    print('CAMPAIGN STORY UI PASSED: linked approved adjustment, literal text, PDF',flush=True)
    a.get_by_role('button',name='Audit condiviso',exact=True).click()
    a.locator('[data-chronicle-event=proposal]').get_by_text('Proposta propria',exact=True).wait_for()
    assert a.locator('[data-cloud=chronicleView][data-id=audit]').get_attribute('aria-pressed')=='true'
    a.locator('[data-chronicle-event=approved]').get_by_text('Bonus collaudo grafico',exact=True).wait_for()
    filt=a.locator('form[data-cloud-form=chronicleFilter]')
    filt.locator('select[name=type]').select_option('proposal')
    filt.get_by_role('button',name='Applica filtri').click()
    a.get_by_text('1 evento · Pagina 1 di 1',exact=True).wait_for()
    assert a.locator('[data-chronicle-event]').count()==1
    audit_pdf=export_pdf(a,'Esporta PDF cronache','cronache-audit-')
    assert b'Proposta propria' in audit_pdf and b'Il ponte resistette.' not in audit_pdf
    assert b'Bonus collaudo grafico' not in audit_pdf
    print('CAMPAIGN PDF UI PASSED: ranking, diary, filtered audit',flush=True)
    a.get_by_role('button',name='Notifiche',exact=True).click()
    nc=a.locator('[data-notification]').filter(has_text='Risultato ufficiale confermato')
    nc.wait_for()
    check_feed(a)
    check_reflow(a,'notifiche')
    assert nc.get_attribute('data-read')=='false'
    nc.get_by_role('button',name='Segna come letta').click()
    nc.get_by_text('Letta',exact=True).wait_for()
    assert nc.get_attribute('data-read')=='true'
    a.get_by_role('button',name='Da leggere',exact=True).click()
    a.locator('[data-cloud=noticeFilter][data-id=unread][aria-pressed=true]').wait_for()
    assert not a.locator('[data-notification]').filter(has_text='Risultato ufficiale confermato').count()
    a.get_by_role('button',name='Tutte',exact=True).click()
    nc.get_by_text('Letta',exact=False).wait_for()
    print('NOTIFICATION UI PASSED: read, filter, re-read',flush=True)
    a.get_by_role('button',name='Incontri',exact=True).click()
    a.get_by_role('button',name='Apri dopobattaglia').click()
    fa=a.frame_locator('#bcCampaignPreview iframe')
    fa.get_by_role('heading',name='Risultato confermato da entrambi').wait_for()
    print('SHARED RANKING UI PASSED: authoritative points before progression',flush=True)
    # Each player calculates only their own postbattle draft. The other player
    # can leave; immutable results and company locks remain intact.
    def begin_post(pg,f):
      f.get_by_role('button',name='Inizia dopobattaglia').evaluate('(el)=>{if(el.disabled)throw Error("Disabled postbattle");el.click()}')
      f.get_by_text('Bozza locale salvata',exact=False).wait_for(timeout=20000)
      frame=pg.locator('#bcCampaignPreview iframe').element_handle().content_frame()
      result=frame.evaluate('({history:S.campaignHistory, infl:S.infl, xp:S.h.map(u=>u.xp)})')
      assert len(result['history'])==1 and result['history'][0]['xp']>0
      assert not f.get_by_role('button',name='Inizia dopobattaglia').count()
      return result
    postA=begin_post(a,fa)
    a.get_by_role('button',name='Esci e torna alle battaglie').click()
    a.get_by_text('Risultato confermato da entrambi · Dopobattaglia in attesa').wait_for()
    postB=begin_post(b,fb)
    assert postA['history'][0]['score']==list(reversed(postB['history'][0]['score']))
    a.get_by_role('button',name='Apri dopobattaglia').click()
    fa=a.frame_locator('#bcCampaignPreview iframe')
    fa.locator('#bcPostStatus').wait_for()
    frame=a.locator('#bcCampaignPreview iframe').element_handle().content_frame()
    assert frame.evaluate('({history:S.campaignHistory, infl:S.infl, xp:S.h.map(u=>u.xp)})')==postA
    assert not fa.get_by_role('button',name='Inizia dopobattaglia').count()
    fa.locator('#nav [data-tab="hist"]').click()
    fa.get_by_text('Storico della campagna',exact=True).wait_for()
    fa.locator('#nav [data-tab="bat"]').click()
    fa.get_by_role('button',name='Salva bozza locale').evaluate('(el)=>el.click()')
    fa.get_by_text('Bozza locale salvata',exact=False).wait_for()
    # Register first player, then recover the still-pending second player
    # after the first company has a newer server revision.
    assert a.evaluate('cid=>test.roster(cid)',cid)==originalA
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    def commit_post(pg,f):
      f.get_by_role('button',name='Registra dopobattaglia').evaluate('(el)=>el.click()')
      f.locator('[data-m="ok"]').click()
      pg.get_by_text('Dopobattaglia registrato · Compagnia liberata',exact=True).wait_for(timeout=30000)
    commit_post(a,fa)
    assert a.evaluate('cid=>test.roster(cid)',cid)['prior']['battles'][0]['id']==postA['history'][0]['id']
    assert b.evaluate('cid=>test.roster(cid)',cid)==originalB
    b.get_by_role('button',name='Esci e torna alle battaglie').click()
    b.get_by_role('button',name='Apri dopobattaglia').click()
    fb=b.frame_locator('#bcCampaignPreview iframe')
    fb.get_by_role('button',name='Registra dopobattaglia').wait_for()
    frame=b.locator('#bcCampaignPreview iframe').element_handle().content_frame()
    assert frame.evaluate('({history:S.campaignHistory, infl:S.infl, xp:S.h.map(u=>u.xp)})')==postB
    commit_post(b,fb)
    for pg,post in ((a,postA),(b,postB)):
      pg.get_by_role('button',name='La mia compagnia',exact=True).click()
      pg.locator('.cp-company-summary').wait_for()
      assert 'Influenza: '+str(post['infl']) in pg.locator('.cp-company-summary').inner_text()
      assert pg.get_by_role('button',name='Storico della compagnia').count()==1
      pg.get_by_role('button',name='Storico della compagnia').click()
      pg.get_by_role('heading',name='Storico della compagnia').wait_for()
      current=pg.evaluate('cid=>test.roster(cid)',cid)
      assert len(current['prior']['battles'])==1 and current['prior']['battles'][0]['id']==post['history'][0]['id']
      assert current['data']['infl']==post['infl']
      pg.get_by_role('button',name='Uscita modalità campagna').click()
      assert pg.locator('#bcAppHeader').is_visible() and not pg.locator('#bcCampaignPreview').is_visible()
    # UI: an absent participant leaves a reservation locked, founder closes
    # without consent, while the other account has no admin control.
    for pg in (a,b):
      pg.locator('#campaign-menu').click()
      pg.locator('[data-cloud=detail][data-id="'+cid+'"]').click()
      pg.get_by_role('button',name='Incontri',exact=True).click()
    a.get_by_role('button',name='Proponi incontro').click()
    a.locator('form[data-cloud-form=official] select[name=scenarioIndex]').select_option('custom:s1')
    preview=a.locator('[data-official-custom-preview]')
    preview.get_by_text('Scenario condiviso prova',exact=True).wait_for()
    preview.get_by_text('Definizione scenario',exact=True).click()
    preview.get_by_text('Testo <img src=x onerror=alert(1)>',exact=True).wait_for()
    assert not preview.locator('img').count()
    a.locator('form[data-cloud-form=official] button').click()
    for pg in (a,b):
      pg.locator('[data-official-custom]').get_by_text('Scenario personalizzato concordato: Scenario condiviso prova',exact=True).wait_for()
    received=b.locator('[data-official] > article').filter(has_text='Scenario personalizzato concordato: Scenario condiviso prova')
    sent=a.locator('[data-official] > article').filter(has_text='Scenario personalizzato concordato: Scenario condiviso prova')
    received.get_by_role('button',name='Accetta',exact=True).click()
    sent.get_by_role('button',name='Prepara battaglia (impegna compagnie)',exact=True).click()
    for row in (sent,received):
      row.get_by_text('Definizione conservata nella prenotazione.',exact=True).wait_for()
      row.get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    sent.get_by_role('button',name='Apri battaglia ufficiale',exact=True).click()
    received.get_by_role('button',name='Entra nella battaglia ufficiale',exact=True).click()
    fa=a.frame_locator('#bcCampaignPreview iframe');fb=b.frame_locator('#bcCampaignPreview iframe')
    for pg in (a,b):
      pg.wait_for_function('test.state()?.connected && test.state()?.hostOnline && test.state()?.guestOnline')
    click(fa,'prepare')
    a.wait_for_function('test.state()?.setup?.id')
    b.wait_for_function('test.state()?.setup?.id')
    ratings=a.evaluate('()=>[test.state().hostCompany.rating,test.state().guestCompany.rating]')
    rating_choice()
    click(fa,'scenario:assigned')
    click(fa,'ready');click(fb,'ready');click(fa,'match:start')
    for f in (fa,fb):
      f.locator('[data-bc-online-criterion="0"]').wait_for()
      assert not f.locator('[data-bc-lobby="match:plus"]').count()
    fa.locator('[data-bc-online-criterion="0"]').select_option('4')
    b.wait_for_function('test.state()?.match?.hostScore?.points===4')
    fb.locator('[data-bc-online-criterion="0"]').select_option('4')
    a.wait_for_function('test.state()?.match?.guestScore?.points===4')
    for pg in (a,b):pg.get_by_role('button',name='Esci e torna alle battaglie').click()
    sent.get_by_role('button',name='Richiedi annullamento',exact=True).click()
    received.get_by_role('button',name='Conferma annullamento',exact=True).click()
    for row in (sent,received):
      row.get_by_text('Battaglia annullata da entrambi · Compagnie liberate',exact=True).wait_for()
      row.get_by_text('Definizione conservata nella prenotazione.',exact=True).wait_for()
    print('SHARED CUSTOM SCENARIO AGREEMENT PASSED: both clients see immutable definition, play enabled, mutual cancellation',flush=True)
    a.get_by_role('button',name='Proponi incontro').click()
    a.locator('form[data-cloud-form=official]').wait_for()
    assert a.locator('select[name=scenarioIndex]').input_value()=='random-unique'
    assert a.locator('select[name=drawGroup]').input_value()=='table1'
    assert a.get_by_text('Preferenza del regolamento V2 (modificabile prima dell’invio).').is_visible()
    print('SHARED SCENARIO PREFERENCES PASSED: versioned administrator default applied to new proposal',flush=True)
    a.locator('form[data-cloud-form=official] button').click()
    a.locator('[data-scenario-draw]').wait_for()
    assert a.locator('[data-scenario-draw]').inner_text()=='Scenari già giocati esclusi: 1 · Scenari disponibili: 5'
    sent=a.locator('[data-official] article').filter(has_text='Inviato · In attesa')
    received=b.locator('[data-official] article').filter(has_text='Ricevuto · In attesa')
    sent.get_by_text('Scenario concordato:',exact=False).wait_for()
    received.get_by_text('Scenario concordato:',exact=False).wait_for()
    assert sent.get_by_text('Scenario concordato:',exact=False).inner_text()==received.get_by_text('Scenario concordato:',exact=False).inner_text()
    assert sent.get_by_text('Scenario concordato:',exact=False).inner_text().split(': ',1)[1] in ['Show of Strength','The Wolves Attack','Fog of War','Tame the Beast','Rescue']
    print('ANTI-REPEAT STANDARD SCENARIO PASSED: both clients see draw excluding confirmed match, cancelled excluded from history',flush=True)
    b.locator('[data-official]').get_by_role('button',name='Accetta',exact=True).click()
    a.locator('[data-official]').get_by_role('button',name='Prepara battaglia (impegna compagnie)',exact=True).click()
    a.locator('[data-official]').get_by_text('Battaglia preparata · Compagnie impegnate',exact=True).wait_for()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    assert not b.get_by_role('button',name='Simula classifica').count()
    assert not b.locator('[data-cloud=forceClose]').filter(has_text='Forza chiusura campagna').count()
    reveal_admin_action(a,'forceClose').click()
    form=a.locator('form[data-cloud-form=forceClose]')
    form.locator('textarea').fill('Giocatore non disponibile')
    form.locator('input[type=checkbox]').check()
    form.locator('button').click()
    a.get_by_text('Chiusura forzata',exact=True).wait_for()
    assert 'Giocatore non disponibile' in a.locator('#bcCampaignPreview main').inner_text()
    b.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    b.get_by_text('Chiusura forzata',exact=True).wait_for()
    assert len(b.evaluate('cid=>test.roster(cid)',cid)['prior']['battles'])==1
    reveal_admin_action(a,'archive').click()
    a.get_by_text('Archiviata · Libera',exact=True).wait_for()
    for pg in (a,b):
      pg.get_by_role('button',name='Notifiche',exact=True).click()
      n=pg.locator('[data-notification]').filter(has_text='Risultato ufficiale confermato')
      n.get_by_text('Letta' if pg==a else 'Da leggere',exact=True).wait_for()
      check_feed(pg)
      assert n.get_attribute('data-read')==('true' if pg==a else 'false')
      assert not pg.locator('[data-notification]').filter(has_text='Incontro ufficiale · Accettato').count()
      pg.get_by_role('button',name='Cronache',exact=True).click()
      pg.get_by_role('heading',name='Diario di gioco').wait_for()
      check_feed(pg)
      assert pg.locator('[data-chronicle-event=result]').count()==1
      pg.locator('[data-chronicle-event=narrative]').get_by_text('<b>Il ponte resistette.</b>',exact=True).wait_for()
      assert not pg.locator('form[data-cloud-form=narrative]').count()
      pg.get_by_role('button',name='Audit condiviso',exact=True).click()
      pg.locator('[data-chronicle-event=closure]').get_by_text('Giocatore non disponibile',exact=True).wait_for()
      assert not pg.locator('form[data-cloud-form=rankingAdjustment]').count()
    archived_pdf=export_pdf(b,'Esporta PDF cronache','cronache-audit-')
    assert b'Giocatore non disponibile' in archived_pdf and b'Archiviata' in archived_pdf
    print('CHRONICLE UI PASSED: both clients, confirmed-only game, shared audit, filters, archived read-only',flush=True)
    print('FORCED CLOSURE UI PASSED: reason, sealed reservation, retained history, archived',flush=True)
    print('OFFICIAL COMMIT PASSED: both graphical postbattles persisted independently, second re-entry after first revision, history retained',flush=True)
    # New turn lifecycle: independent campaign, two authenticated clients.
    for pg in (a,b):
      pg.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.get_by_role('button',name='Crea campagna',exact=True).click()
    a.locator('input[name=name]').fill('Browser turns')
    a.locator('select[name=mode]').select_option('turns')
    a.locator('input[name=companyApproval]').uncheck()
    a.locator('form[data-cloud-form=new] button').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Gestione turni',exact=True).click()
    check_subpage(a,1)
    f=a.locator('form[data-cloud-form=turnSettings]')
    f.locator('select[name=pairing]').select_option('manual')
    f.locator('input[name=battles]').fill('2')
    f.get_by_role('button').click()
    a.get_by_text('Configurazione salvata.',exact=True).wait_for()
    assert not a.locator('form[data-cloud-form=turnOpen]').count()
    a.get_by_role('button',name='Torna alla gestione',exact=True).click()
    a.get_by_role('button',name='Genera invito condivisibile').click()
    a.locator('form[data-cloud-form=invite] button').click()
    a.get_by_role('heading',name='Condividi invito').wait_for()
    turn_invite=a.locator('label').filter(has_text='Codice').locator('input').input_value()
    a.get_by_role('button',name='Torna alla campagna').click()
    b.get_by_role('button',name='Entra con invito').click()
    b.locator('input[name=code]').fill(turn_invite)
    b.locator('form[data-cloud-form=join] button').click()
    for pg in (a,b):
      pg.get_by_role('button',name='La mia compagnia',exact=True).click()
      pg.get_by_role('button',name='Iscrivi armata personale selezionata').click()
      pg.locator('form[data-cloud-form=enroll] button').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Avvia campagna',exact=True).click()
    a.get_by_role('button',name='Gestione turni',exact=True).click()
    b.get_by_role('button',name='Incontri',exact=True).click()
    b.get_by_role('button',name='Consulta turni',exact=True).click()
    b.get_by_text('Manuali',exact=True).wait_for()
    assert not b.locator('form[data-cloud-form=turnSettings],form[data-cloud-form=turnOpen]').count()
    f=a.locator('form[data-cloud-form=turnOpen]')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button').click()
    a.get_by_text('Turno aperto.',exact=True).wait_for()
    assert not a.locator('form[data-cloud-form=turnOpen]').count()
    b.get_by_role('button',name='Aggiorna turni',exact=True).click()
    b.locator('[data-turn]').get_by_text('Manuali · 2 battaglie per giocatore · Configurazione V1',exact=True).wait_for()
    check_subpage(a,1)
    check_subpage(b,2)
    assert b.locator('.cp-sub-calendar').count()==1
    check_reflow(a,'turni e calendario')
    f=a.locator('form[data-cloud-form=turnSettings]')
    f.locator('select[name=pairing]').select_option('random')
    f.locator('input[name=battles]').fill('3')
    f.get_by_role('button').click()
    a.get_by_text('Configurazione salvata.',exact=True).wait_for()
    a.locator('[data-turn]').get_by_text('Manuali · 2 battaglie per giocatore · Configurazione V1',exact=True).wait_for()
    f=a.locator('form[data-cloud-form=turnClose]')
    f.locator('textarea').fill('Nessun incontro previsto')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button').click()
    a.get_by_text('Turno chiuso.',exact=True).wait_for()
    f=a.locator('form[data-cloud-form=turnOpen]')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button').click()
    a.get_by_text('Turno aperto.',exact=True).wait_for()
    b.get_by_role('button',name='Aggiorna turni',exact=True).click()
    b.locator('[data-turn]').get_by_text('Casuali · 3 battaglie per giocatore · Configurazione V2',exact=True).wait_for()
    b.locator('[data-turn]').get_by_text('Nessun incontro previsto',exact=True).wait_for()
    assert b.locator('[data-turn]').count()==2
    assert not b.locator('form[data-cloud-form=turnClose]').count()
    print('TURN LIFECYCLE UI PASSED: configuration, permissions, immutable snapshot, manual closure, next turn, two clients',flush=True)
    f=a.locator('form[data-cloud-form=turnRandom]')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button').click()
    a.get_by_text('Calendario aggiornato.',exact=True).wait_for()
    assert a.locator('[data-turn-fixture]').count()==3
    assert not a.locator('form[data-cloud-form=turnRandom]').count()
    assert not a.locator('form[data-cloud-form=turnClose]').count()
    ff=a.locator('form[data-cloud-form=turnDate]').first
    ff.locator('input[name=scheduled]').fill('2027-01-15T16:30')
    ff.locator('input[name=reason]').fill('Proroga concordata')
    target=ff.get_attribute('data-game')
    ff.get_by_role('button').click()
    a.locator('[data-turn-fixture="'+target+'"]').get_by_text('Proroga concordata',exact=False).wait_for()
    b.get_by_role('button',name='Aggiorna turni',exact=True).click()
    postponed=b.locator('[data-turn-fixture="'+target+'"]')
    postponed.get_by_text('Proroga concordata',exact=False).wait_for()
    assert b.locator('[data-turn-fixture]').count()==3
    assert not b.locator('form[data-cloud-form=turnDate]').count()
    assert '2027' in postponed.inner_text()
    print('RANDOM CALENDAR UI PASSED: synchronized fixtures, date, limits and role permissions',flush=True)
    a.get_by_role('button',name='Incontri',exact=True).click()
    a.get_by_role('button',name='Consulta turni',exact=True).click()
    a.locator('[data-turn-fixture]').first.get_by_role('button',name='Concorda scenario e incontro').click()
    form=a.locator('form[data-cloud-form=official]')
    form.locator('select[name=scenarioIndex]').select_option('1')
    form.get_by_role('button',name='Invia sfida').click()
    a.get_by_text('Incontro del calendario a turni',exact=True).wait_for()
    b.locator('[data-cloud=section][data-id=battles]').click()
    b.get_by_text('Incontro del calendario a turni',exact=True).wait_for()
    b.locator('[data-cloud=officialDecline]').first.click()
    a.get_by_text('Rifiutato',exact=False).first.wait_for()
    print('TURN OFFICIAL LINK UI PASSED: calendar proposal and second client refusal',flush=True)
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Gestione turni',exact=True).click()
    form=a.locator('form[data-cloud-form=turnDecision]').first
    form.wait_for()
    assert a.locator('form[data-cloud-form=turnDecision]').count()==3
    for i in range(3):
      form=a.locator('form[data-cloud-form=turnDecision]').first
      gid=form.get_attribute('data-game')
      reason='Non disputato per prova '+str(i+1)
      form.locator('textarea').fill(reason)
      form.locator('input[name=confirm]').check()
      form.get_by_role('button').click()
      a.locator('[data-turn-fixture="'+gid+'"]').get_by_text(reason,exact=False).wait_for()
    close=a.locator('form[data-cloud-form=turnClose]')
    close.locator('textarea').fill('Fine collaudo motivato')
    close.locator('input[name=confirm]').check()
    close.get_by_role('button').click()
    a.get_by_text('Turno chiuso.',exact=True).wait_for()
    assert a.locator('[data-turn-fixture]').count()==3
    b.get_by_role('button',name='Incontri',exact=True).click()
    b.get_by_role('button',name='Consulta turni',exact=True).click()
    b.get_by_text('Fine collaudo motivato',exact=True).wait_for()
    assert not b.locator('form[data-cloud-form=turnDecision]').count()
    assert b.locator('[data-turn-fixture]').count()==3
    print('TURN CLOSURE UI PASSED: decisions, reasons, history, two clients',flush=True)
    # 24.11A: real departure flow and public history on a previously used campaign.
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    b.get_by_role('button',name='Ritirati dalla campagna').wait_for()
    assert not b.locator('[data-cloud=memberDeparture]').filter(has_text='Espelli partecipante').count()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    reveal_admin_action(a,'memberDeparture').click()
    f=a.locator('form[data-cloud-form=memberDeparture]')
    f.locator('textarea').fill('Motivo espulsione collaudo')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Conferma espulsione',exact=True).click()
    a.get_by_text('Motivazione: Motivo espulsione collaudo',exact=True).wait_for()
    b.get_by_text('Accesso alla campagna non più disponibile.',exact=True).wait_for()
    b.get_by_role('button',name='Entra con invito').wait_for()
    a.get_by_role('button',name='Cronache',exact=True).click()
    a.get_by_role('button',name='Audit condiviso',exact=True).click()
    a.get_by_text('Motivo espulsione collaudo',exact=True).wait_for()
    assert b'Motivo espulsione collaudo' in export_pdf(a,'Esporta PDF cronache','cronache-audit-')
    print('MEMBER DEPARTURE UI PASSED: explicit confirmation, role, access revocation, audit PDF',flush=True)
    # 24.11B: transfer from non-playing founder, former organizer withdrawal.
    a.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.get_by_role('button',name='Crea campagna',exact=True).click()
    a.locator('input[name=name]').fill('Browser ownership')
    a.locator('input[name=founderPlayer]').uncheck()
    a.locator('form[data-cloud-form=new] button').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Genera invito condivisibile').click()
    a.locator('form[data-cloud-form=invite] button').click()
    a.get_by_role('heading',name='Condividi invito').wait_for()
    inv=a.locator('label').filter(has_text='Codice').locator('input').input_value()
    a.get_by_role('button',name='Torna alla campagna').click()
    b.get_by_role('button',name='Entra con invito').click()
    b.locator('input[name=code]').fill(inv)
    b.locator('form[data-cloud-form=join] button').click()
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    assert not b.locator('[data-cloud=transferOwnership]').filter(has_text='Trasferisci proprietà').count()
    a.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    reveal_admin_action(a,'appoint').click()
    # N7D: the other connected client sees its new role without manual refresh.
    b.get_by_role('button',name='Gestisci campagna',exact=True).wait_for()
    reveal_admin_action(a,'transferOwnership').click()
    f=a.locator('form[data-cloud-form=transferOwnership]')
    f.wait_for()
    check_subpage(a)
    assert f.evaluate("e=>getComputedStyle(e).borderTopColor")=='rgb(188, 130, 112)'
    f.locator('textarea').fill('Passaggio proprietà collaudo')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Conferma trasferimento').click()
    a.get_by_role('button',name='Panoramica campagna',exact=True).click()
    a.get_by_role('button',name='Ritirati dalla campagna').wait_for()
    assert not a.locator('[data-cloud=transferOwnership]').filter(has_text='Trasferisci proprietà').count()
    b.locator('#bcCampaignPreview > nav [aria-current=page]').click()
    b.get_by_role('button',name='Gestisci campagna',exact=True).click()
    reveal_admin_action(b,'revokeAdmin')
    assert not b.locator('[data-cloud=memberDeparture]').filter(has_text='Ritirati dalla campagna').count()
    # The former owner is still an administrator until the new owner revokes it.
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    reveal_admin_action(b,'revokeAdmin').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).wait_for(state='hidden')
    a.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
    a.get_by_role('button',name='Ritirati dalla campagna').click()
    f=a.locator('form[data-cloud-form=memberDeparture]')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Conferma ritiro',exact=True).click()
    a.get_by_role('heading',name='Le mie campagne',exact=True).wait_for()
    b.get_by_role('button',name='Cronache',exact=True).click()
    b.get_by_role('button',name='Audit condiviso',exact=True).click()
    b.get_by_text('Passaggio proprietà collaudo',exact=True).wait_for()
    assert b'Passaggio propriet' in export_pdf(b,'Esporta PDF cronache','cronache-audit-')
    print('OWNERSHIP TRANSFER UI PASSED: former organizer, new owner authority, withdrawal and immutable audit',flush=True)
    # CDE: own correction and delegated approval, then replacement.
    b.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.get_by_role('button',name='Crea campagna',exact=True).click()
    a.locator('input[name=name]').fill('Browser admin changes')
    a.locator('input[name=founderPlayer]').check()
    a.locator('input[name=companyApproval]').uncheck()
    a.locator('form[data-cloud-form=new] button').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Genera invito condivisibile').click()
    a.locator('form[data-cloud-form=invite] button').click()
    a.get_by_role('heading',name='Condividi invito').wait_for()
    inv=a.locator('label').filter(has_text='Codice').locator('input').input_value()
    a.get_by_role('button',name='Torna alla campagna').click()
    b.get_by_role('button',name='Entra con invito').click()
    b.locator('input[name=code]').fill(inv)
    b.locator('form[data-cloud-form=join] button').click()
    for pg in (a,b):
      pg.get_by_role('button',name='La mia compagnia',exact=True).click()
      pg.get_by_role('button',name='Iscrivi armata personale selezionata').click()
      pg.locator('form[data-cloud-form=enroll] button').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Rettifiche e sostituzioni',exact=True).click()
    check_subpage(a,1)
    a.get_by_role('button',name='Consenti sostituzione',exact=True).click()
    a.get_by_role('button',name='La mia compagnia',exact=True).click()
    a.get_by_role('button',name='Rettifiche e sostituzioni',exact=True).click()
    a.locator('.cp-member').filter(has_text='(tu)').get_by_role('button',name='Proponi rettifica',exact=True).click()
    f=a.locator('form[data-cloud-form=companyChange]')
    f.locator('input[name=influence]').fill('17')
    f.locator('input[name=influence]').press('Tab')
    f.locator('select[name=delegate]').select_option(index=1)
    f.locator('textarea[name=reason]').fill('Rettifica influenza browser')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Registra richiesta').click()
    a.get_by_text('Rettifica influenza browser',exact=False).wait_for()
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    b.get_by_role('button',name='Convalide delegate',exact=True).click()
    b.get_by_role('button',name='Dettagli richiesta',exact=True).click()
    f=b.locator('form[data-cloud-form=companyDecision]')
    f.wait_for()
    check_subpage(b)
    f.locator('textarea[name=reason]').fill('Rettifica verificata')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Registra decisione').click()
    b.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
    assert not b.get_by_role('button',name='Convalide delegate',exact=True).count()
    a.get_by_role('button',name='Aggiorna richieste',exact=True).click()
    a.get_by_role('button',name='Richiedi sostituzione da armata personale',exact=True).click()
    f=a.locator('form[data-cloud-form=companyChange]')
    f.locator('select[name=delegate]').select_option(index=1)
    f.locator('textarea[name=reason]').fill('Sostituzione browser')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Registra richiesta').click()
    a.get_by_text('Sostituzione browser',exact=False).wait_for()
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    b.get_by_role('button',name='Convalide delegate',exact=True).click()
    b.get_by_role('button',name='Dettagli richiesta',exact=True).first.click()
    f=b.locator('form[data-cloud-form=companyDecision]')
    f.locator('textarea[name=reason]').fill('Sostituzione verificata')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Registra decisione').click()
    b.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
    assert not b.get_by_role('button',name='Convalide delegate',exact=True).count()
    b.get_by_role('button',name='Cronache',exact=True).click()
    b.get_by_role('button',name='Audit condiviso',exact=True).click()
    b.get_by_text('Sostituzione verificata',exact=True).wait_for()
    assert b'Sostituzione verificata' in export_pdf(b,'Esporta PDF cronache','cronache-audit-')
    # G: the founder downloads a complete historical archive without granting
    # export to the other member; final deletion remains unavailable.
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    reveal_admin_action(a,'normalClose').click()
    check_subpage(a)
    a.locator('form[data-cloud-form=normalClose] input[type=checkbox]').check()
    a.locator('form[data-cloud-form=normalClose] button').click()
    reveal_admin_action(a,'archive')
    a.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.locator('[data-campaign-group=archive] summary').wait_for()
    concluded_card=a.locator('[data-campaign-group=archive] [data-campaign-card]').filter(has_text='Browser admin changes')
    assert not concluded_card.is_visible()
    a.locator('[data-campaign-group=archive] summary').click()
    assert concluded_card.locator('[data-campaign-status=concluded]').is_visible()
    concluded_card.get_by_role('button',name='Apri campagna').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    reveal_admin_action(a,'archive').click()
    with a.expect_download() as downloaded:
        a.get_by_role('button',name='Esporta archivio JSON',exact=True).click()
    arc=json.loads(Path(downloaded.value.path()).read_text())
    assert arc['format']=='bc-campaign-archive' and arc['meta']['status']=='archived' and len(arc['companies'])==2 and len(arc['changes'])==2
    assert 'invites' not in arc and 'accountBackups' not in arc
    a.get_by_role('button',name='Eliminazione definitiva: verifica disponibilità').click()
    a.get_by_text('Non disponibile automaticamente.',exact=False).wait_for()
    a.get_by_role('button',name='Torna alla campagna').click()
    a.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.locator('[data-campaign-group=archive] summary').wait_for()
    archived_card=a.locator('[data-campaign-group=archive] [data-campaign-card]').filter(has_text='Browser admin changes')
    assert not archived_card.is_visible()
    a.locator('[data-campaign-group=archive] summary').click()
    archived_card.wait_for()
    a.locator('[data-campaign-group=archive] summary').click()
    assert not archived_card.is_visible()
    print('CAMPAIGN ARCHIVE UI PASSED: founder JSON, archived filter and deletion guard',flush=True)
    print('COMPANY CHANGE UI PASSED: own correction, delegate, replacement and PDF',flush=True)
    # Explicit portable transfer: source remains untouched, destination starts fresh.
    a.locator('[data-campaign-group=archive] summary').click()
    source_card=a.locator('[data-campaign-group=archive] [data-campaign-card]').filter(has_text='Browser battle')
    source_card.get_by_role('button',name='Apri campagna').click()
    a.get_by_role('button',name='La mia compagnia',exact=True).click()
    before=a.evaluate('cid=>test.roster(cid)',cid)
    with a.expect_download() as downloaded:
        a.get_by_role('button',name='Esporta compagnia JSON',exact=True).click()
    portable=json.loads(Path(downloaded.value.path()).read_text())
    assert portable['app']=='lotr-bc-roster' and portable['version']==1 and len(portable['armies'])==1
    assert portable['armies'][0]['data']['campaignHistory']==before['prior']['battles'] and before['prior']['battles']
    a.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.get_by_role('button',name='Crea campagna',exact=True).click()
    a.locator('input[name=name]').fill('Browser portable transfer')
    a.locator('input[name=companyApproval]').uncheck()
    a.locator('form[data-cloud-form=new] button').click()
    a.get_by_role('button',name='La mia compagnia',exact=True).click()
    a.get_by_role('button',name='Importa compagnia da JSON',exact=True).click()
    a.locator('input[name=portable]').set_input_files({'name':'archive.json','mimeType':'application/json','buffer':json.dumps(arc).encode()})
    a.get_by_role('button',name='Verifica file').click()
    a.get_by_role('alert').wait_for()
    a.locator('input[name=portable]').set_input_files({'name':'army.json','mimeType':'application/json','buffer':json.dumps(portable).encode()})
    a.get_by_role('button',name='Verifica file').click()
    a.get_by_role('heading',name='Conferma copia indipendente').wait_for()
    a.get_by_role('button',name='Annulla',exact=True).click()
    a.get_by_role('button',name='Importa compagnia da JSON',exact=True).click()
    a.locator('input[name=portable]').set_input_files({'name':'army.json','mimeType':'application/json','buffer':json.dumps(portable).encode()})
    a.get_by_role('button',name='Verifica file').click()
    a.locator('form[data-cloud-form=enrollFileConfirm] input[name=confirm]').check()
    a.get_by_role('button',name='Iscrivi copia',exact=True).click()
    a.get_by_text('In approvazione',exact=True).wait_for()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Genera invito condivisibile').click()
    a.locator('form[data-cloud-form=invite] button').click()
    a.get_by_role('heading',name='Condividi invito').wait_for()
    invite_link=a.locator('label').filter(has_text='Link').locator('input').input_value()
    # Full URL pasted on a second verified account, then independent approval.
    b.get_by_role('button',name='Torna alle campagne',exact=True).click()
    b.get_by_role('button',name='Entra con invito',exact=True).click()
    b.locator('input[name=code]').fill(invite_link)
    b.locator('form[data-cloud-form=join] button').click()
    b.get_by_role('heading',name='Panoramica campagna',exact=True).wait_for()
    a.get_by_role('button',name='Torna alla campagna').click()
    reveal_admin_action(a,'appoint').click()
    b.get_by_role('button',name='Gestisci campagna',exact=True).click()
    b.locator('[data-cloud=approve]').first.click()
    a.get_by_role('button',name='La mia compagnia',exact=True).click()
    a.get_by_role('button',name='Esporta compagnia JSON',exact=True).wait_for()
    destination=a.evaluate("test.campaigns().then(rows=>rows.find(r=>r.meta?.name==='Browser portable transfer'||r.name==='Browser portable transfer')?.id)")
    assert destination and destination!=cid
    copied=a.evaluate('cid=>test.roster(cid)',destination)
    assert copied['prior']['battles']==[] and copied['data']['previousCampaignRecords']['battles']==before['prior']['battles']
    assert a.evaluate('cid=>test.roster(cid)',cid)==before
    assert not a.get_by_role('button',name='Importa compagnia da JSON',exact=True).count()
    a.get_by_role('button',name='Storico della compagnia').click()
    a.get_by_role('heading',name='Storico precedente (non valido per la classifica)').wait_for()
    print('COMPANY PORTABLE UI PASSED: single JSON, invalid archive, cancel, independent prior history and unchanged source',flush=True)
    a.get_by_role('button',name='Torna alle campagne',exact=True).click()
    a.get_by_role('button',name='Crea campagna',exact=True).click()
    a.locator('input[name=name]').fill('Browser foundation R1')
    a.locator('form[data-cloud-form=new] button').click()
    a.get_by_role('button',name='La mia compagnia',exact=True).click()
    a.get_by_role('button',name='Crea compagnia da zero',exact=True).click()
    a.get_by_role('button',name='Scegli eroi',exact=True).click()
    a.locator('input[name=name]').fill('Fondazione isolata')
    a.locator('input[name=confirm]').check()
    a.get_by_role('button',name='Fonda e iscrivi').click()
    a.get_by_role('button',name='Esporta compagnia JSON',exact=True).wait_for()
    assert a.get_by_text('Fondazione isolata',exact=True).count()>0
    print('N7D R1 FOUNDATION AND OWNER APPROVAL PASSED',flush=True)
    print('BROWSER INTEGRATION PASSED: real two clients, graphical engine MVP, result, independent temporary and official histories',flush=True)
    browser.close()
finally:
  server.terminate()
  server.wait()
  shutil.rmtree(root,ignore_errors=True)
