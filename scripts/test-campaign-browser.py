import os, urllib.request, json, subprocess, tempfile, shutil
from datetime import datetime, timedelta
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
try:
  with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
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
    # Use the same campaign menu entrypoint as the app, not SDK writes from the test.
    a.locator('#campaign-menu').click()
    a.get_by_role('heading',name='Le mie campagne').wait_for()
    workspace=a.locator('#bcCampaignPreview')
    assert workspace.evaluate("(e)=>e.tagName==='SECTION' && !e.closest('dialog')")
    assert not a.locator('#bcAppHeader').is_visible() and not a.locator('#app').is_visible()
    a.get_by_role('button',name='Torna alle armate').click()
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
    a.get_by_role('button',name='Torna alla gestione').click()
    a.get_by_role('button',name='Simula classifica').click()
    a.get_by_text('Posizione 1 · Giocatore A',exact=True).wait_for()
    a.get_by_role('button',name='Torna alla gestione').click()
    print('RANKING SIMULATOR PASSED: fictional results, adjustment, validation, no persistence',flush=True)
    a.get_by_role('button',name='Regolamento campagna',exact=True).click()
    a.get_by_role('heading',name='Regolamento campagna',exact=True).wait_for()
    a.locator('input[name=majorWin]').fill('7')
    written='Regola A\n<img src=x onerror=alert(1)> testo letterale'
    a.locator('textarea[name=narrativeRules]').fill(written)
    a.locator('input[name=honorRoll]').check()
    a.locator('form[data-cloud-form=rankingConfig] input[name=confirm]').check()
    a.get_by_role('button',name='Pubblica regolamento campagna').click()
    a.get_by_text('Versione 1 pubblicata.',exact=True).wait_for()
    a.get_by_text('Versione 1 · Corrente',exact=True).wait_for()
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
      pg.get_by_role('button',name='Iscrivi armata personale selezionata').click()
      pg.locator('form[data-cloud-form=enroll] button').click()
      pg.get_by_role('heading',name='Gestione campagna').wait_for()
      pg.get_by_role('button',name='Battaglie',exact=True).click()
      pg.get_by_role('button',name='Amichevole offline').wait_for()
      assert pg.locator('[data-cloud=section][data-id=battles]').get_attribute('aria-current')=='page'
    b.get_by_role('button',name='Gestisci campagna',exact=True).click()
    b.get_by_role('button',name='Libreria scenari',exact=True).click()
    b.get_by_text('Scenario condiviso prova',exact=True).wait_for()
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
    b.get_by_role('button',name='Torna alla gestione').click()
    print('SCENARIO PROPOSAL UI PASSED: player proposal, admin approval, second client catalogue',flush=True)
    print('SHARED SCENARIO CATALOGUE UI PASSED: preview, explicit publish, literal text, local copy unchanged, second account read-only',flush=True)
    b.get_by_role('button',name='Regolamento campagna',exact=True).click()
    b.get_by_text('Versione 1 · Corrente',exact=True).wait_for()
    assert not b.get_by_role('button',name='Pubblica regolamento campagna').count()
    assert not b.locator('[data-ranking-presets]').count()
    assert not b.locator('textarea[name=narrativeRules]').count()
    assert b.locator('[data-regulation-text]').inner_text()==written
    assert b'Regola A' in export_pdf(b,'Esporta PDF regolamento V1','regolamento-')
    b.get_by_role('button',name='Battaglie',exact=True).click()
    print('RANKING CONFIG UI PASSED: admin publish, other account read-only',flush=True)
    originalA=a.evaluate('cid=>test.roster(cid)',cid);originalB=b.evaluate('cid=>test.roster(cid)',cid)
    # Activate the free campaign and agree an appointment independently of friendly mode.
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Avvia campagna').click()
    a.get_by_role('button',name='Battaglie',exact=True).click()
    b.get_by_role('button',name='Aggiorna').click()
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
    old_pdf=export_pdf(a,'Esporta PDF regolamento V1','regolamento-')
    new_pdf=export_pdf(a,'Esporta PDF regolamento V2','regolamento-')
    assert b'Regola A' in old_pdf and b'Regola B' not in old_pdf
    assert b'Regola B' in new_pdf and b'Regola A' not in new_pdf
    a.get_by_role('button',name='Battaglie',exact=True).click()
    b.get_by_role('button',name='Aggiorna',exact=True).click()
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
      pg.get_by_role('button',name='Apri campagna').click()
      pg.get_by_role('button',name='Battaglie',exact=True).click()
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
    b.get_by_role('button',name='Aggiorna').click()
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
    a.get_by_role('button',name='Aggiorna').click()
    a.get_by_role('button',name='Invita a un’amichevole').click()
    b.get_by_role('button',name='Aggiorna').click()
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
    click(fa,'prepare');click(fb,'adv:infl')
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
      assert pg.get_by_role('button',name='Battaglie',exact=True).is_visible()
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
    click(fa,'prepare');click(fb,'adv:infl')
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
    nc.get_by_role('button',name='Segna come letta').click()
    nc.get_by_text('Letta',exact=False).wait_for()
    a.get_by_role('button',name='Da leggere',exact=True).click()
    a.get_by_role('button',name='Tutte',exact=True).wait_for()
    assert not a.locator('[data-notification]').filter(has_text='Risultato ufficiale confermato').count()
    a.get_by_role('button',name='Tutte',exact=True).click()
    nc.get_by_text('Letta',exact=False).wait_for()
    print('NOTIFICATION UI PASSED: read, filter, re-read',flush=True)
    a.get_by_role('button',name='Battaglie',exact=True).click()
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
      pg.get_by_role('button',name='Panoramica campagna').click()
      pg.get_by_role('button',name='Storico della compagnia').click()
      pg.get_by_role('heading',name='Storico della compagnia').wait_for()
      current=pg.evaluate('cid=>test.roster(cid)',cid)
      assert len(current['prior']['battles'])==1 and current['prior']['battles'][0]['id']==post['history'][0]['id']
      assert current['data']['infl']==post['infl']
      pg.get_by_role('button',name='Torna alle armate').click()
      assert pg.locator('#bcAppHeader').is_visible() and not pg.locator('#bcCampaignPreview').is_visible()
    # UI: an absent participant leaves a reservation locked, founder closes
    # without consent, while the other account has no admin control.
    for pg in (a,b):
      pg.locator('#campaign-menu').click()
      pg.locator('[data-cloud=detail][data-id="'+cid+'"]').click()
      pg.get_by_role('button',name='Battaglie',exact=True).click()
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
    if ratings[0]==ratings[1]:click(fa,'adv:none')
    else:click(fa if ratings[0]<ratings[1] else fb,'adv:infl')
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
    for pg in (a,b):
      pg.get_by_role('button',name='Gestisci campagna',exact=True).click()
    assert not b.get_by_role('button',name='Simula classifica').count()
    assert not b.get_by_role('button',name='Forza chiusura campagna').count()
    a.get_by_role('button',name='Forza chiusura campagna').click()
    form=a.locator('form[data-cloud-form=forceClose]')
    form.locator('textarea').fill('Giocatore non disponibile')
    form.locator('input[type=checkbox]').check()
    form.locator('button').click()
    a.get_by_text('Chiusura forzata',exact=True).wait_for()
    assert 'Giocatore non disponibile' in a.locator('#bcCampaignPreview main').inner_text()
    b.get_by_role('button',name='Aggiorna').click()
    b.get_by_text('Chiusura forzata',exact=True).wait_for()
    assert len(b.evaluate('cid=>test.roster(cid)',cid)['prior']['battles'])==1
    a.get_by_role('button',name='Archivia campagna').click()
    a.get_by_text('Archiviata · Libera',exact=True).wait_for()
    for pg in (a,b):
      pg.get_by_role('button',name='Notifiche',exact=True).click()
      n=pg.locator('[data-notification]').filter(has_text='Risultato ufficiale confermato')
      n.get_by_text('Letta' if pg==a else 'Da leggere',exact=False).wait_for()
      assert not pg.locator('[data-notification]').filter(has_text='Incontro ufficiale · Accettato').count()
      pg.get_by_role('button',name='Cronache',exact=True).click()
      pg.get_by_role('heading',name='Diario di gioco').wait_for()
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
      pg.get_by_role('button',name='Iscrivi armata personale selezionata').click()
      pg.locator('form[data-cloud-form=enroll] button').click()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Avvia campagna',exact=True).click()
    a.get_by_role('button',name='Gestione turni',exact=True).click()
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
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
    b.get_by_role('button',name='Panoramica campagna',exact=True).click()
    b.get_by_role('button',name='Consulta turni',exact=True).click()
    b.get_by_text('Fine collaudo motivato',exact=True).wait_for()
    assert not b.locator('form[data-cloud-form=turnDecision]').count()
    assert b.locator('[data-turn-fixture]').count()==3
    print('TURN CLOSURE UI PASSED: decisions, reasons, history, two clients',flush=True)
    # 24.11A: real departure flow and public history on a previously used campaign.
    b.get_by_role('button',name='Gestisci campagna',exact=True).click()
    b.get_by_role('button',name='Ritirati dalla campagna',exact=True).wait_for()
    assert not b.get_by_role('button',name='Espelli partecipante',exact=True).count()
    a.get_by_role('button',name='Gestisci campagna',exact=True).click()
    a.get_by_role('button',name='Espelli partecipante',exact=True).click()
    f=a.locator('form[data-cloud-form=memberDeparture]')
    f.locator('textarea').fill('Motivo espulsione collaudo')
    f.locator('input[name=confirm]').check()
    f.get_by_role('button',name='Conferma espulsione',exact=True).click()
    a.get_by_text('Motivazione: Motivo espulsione collaudo',exact=True).wait_for()
    b.get_by_role('button',name='Aggiorna',exact=True).click()
    b.get_by_text('Accesso alla campagna non più disponibile.',exact=True).wait_for()
    a.get_by_role('button',name='Cronache',exact=True).click()
    a.get_by_role('button',name='Audit condiviso',exact=True).click()
    a.get_by_text('Motivo espulsione collaudo',exact=True).wait_for()
    assert b'Motivo espulsione collaudo' in export_pdf(a,'Esporta PDF cronache','cronache-audit-')
    print('MEMBER DEPARTURE UI PASSED: explicit confirmation, role, access revocation, audit PDF',flush=True)
    print('BROWSER INTEGRATION PASSED: real two clients, graphical engine MVP, result, independent temporary and official histories',flush=True)
    browser.close()
finally:
  server.terminate()
  server.wait()
  shutil.rmtree(root,ignore_errors=True)
