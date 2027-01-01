"""Smartphone preparation UI with synthetic server responses; no external requests."""
import json,shutil,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
site=Path(sys.argv[1] if len(sys.argv)>1 else 'site').resolve()
project=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./tests/campaign/narrative-fixtures.js').sample()))"],text=True))
chrome=shutil.which('google-chrome') or shutil.which('chromium');assert chrome
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 # Serve the actual editor from a synthetic same-origin site without any external traffic.
 from urllib.parse import urlparse
 def local_route(route):
  url=urlparse(route.request.url)
  if url.netloc!='narrative.test':return route.abort()
  if url.path=='/':return route.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width, initial-scale=1"><section id="bcCampaignPreview" class="cp-workspace"><main><section id="host"></section></main></section>')
  file=site/url.path.lstrip('/')
  if not file.is_file():return route.abort()
  return route.fulfill(path=str(file))
 ctx.route('**/*',local_route)
 page.goto('https://narrative.test/')
 page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><section id="bcCampaignPreview" class="cp-workspace"><main><section id="host"></section></main></section>')
 page.add_style_tag(path=str(site/'css/campaign.css'))
 for name in ['custom-scenarios.js','campaign-narrative.js','campaign-navigation.js','campaign-narrative-online.js']:page.add_script_tag(path=str(site/'js'/name))
 page.evaluate('''p=>{const id='a'.repeat(32),code=id+'.'+'b'.repeat(32);window.requests=[];let created=false,player=false,fail=true;const dto=()=>({id,mode:'narrative',revision:created?2:1,status:'preparation',role:player?'player':'admin',isOwner:!player,isPlayer:player,counts:{players:player?1:0,good:0,evil:0},view:player?{visibility:'progressive',title:p.title,revision:1,current:p.root,nodes:p.nodes.filter(n=>n.id===p.root).map(({next,outcomes,...n})=>n)}:{visibility:'full',project:p,current:p.root},settings:player?undefined:{spectators:true},members:[],proposals:[]});window.restartCreation=()=>{window.pane?.dispose();window.pane=BCNarrativeOnline.create({host:document.querySelector('#host'),uid:'synthetic',start:'create',alive:()=>true,onBack:()=>{window.back=true},request:async d=>{requests.push(d);if(d.action==='list')return {items:created?[{id,title:p.title,mode:'narrative',status:'preparation',role:'admin',revision:2}]:[],next:null};if(d.action==='create'){if(d.project.title==='Bozza R2')return {...dto(),view:{visibility:'full',project:d.project,current:d.project.root}};created=true;if(fail){fail=false;throw Error('Operazione non verificata')}return dto()}if(d.action==='revise'){if(player||d.project.revision!==p.revision+1)throw Error('Revisione non valida');p=d.project;return dto()}if(d.action==='invite')return {code,view:dto()};if(d.action==='join'){player=true;return dto()}if(d.action==='read')return dto();throw Error('unexpected')}})};restartCreation()}''',project)
 # From scratch, unfinished graph blocked, local exit/resume, then optional JSON.
 page.get_by_role('button',name='Crea da zero').click()
 editor=page.frame_locator('iframe[data-story-editor]')
 editor.locator('#mapNodes button').first.wait_for(state='attached')
 assert editor.locator('#mapNodes button').count()==1
 editor.locator('#continueOnline').click()
 assert 'Impossibile continuare' in editor.locator('#message').inner_text()
 assert page.evaluate('requests.length===0')
 editor.locator('#draftTitle').fill('Bozza R2')
 editor.locator('#draftTitle').press('Tab')
 page.get_by_role('button',name='Torna alla scelta').click()
 page.get_by_role('button',name='Riprendi bozza locale').click()
 editor.locator('#mapNodes button').first.wait_for(state='attached')
 assert editor.locator('#draftTitle').input_value()=='Bozza R2'
 # Build a valid graph without using JSON, then enter settings (no online request).
 editor.locator('#addFinal').click()
 editor.locator('#draftSelect').wait_for()
 editor.locator('#list [data-node=n1]').click()
 editor.locator('#tabLinks').click()
 for label in ['Vittoria Bene','Vittoria Male','In caso di pareggio']:
  editor.get_by_label(label,exact=True).select_option('n2')
 editor.locator('#continueOnline').click()
 page.get_by_role('heading',name='Impostazioni campagna narrativa').wait_for()
 assert page.evaluate('requests.length===0')
 page.get_by_role('button',name='Torna all’editor').click()
 editor.locator('#mapNodes button').first.wait_for(state='attached')
 assert editor.locator('#draftTitle').input_value()=='Bozza R2'
 editor.locator('#continueOnline').click()
 page.get_by_role('heading',name='Impostazioni campagna narrativa').wait_for()
 page.get_by_role('button',name='Crea campagna',exact=True).click()
 assert page.evaluate('requests.length===0')
 page.get_by_label('Confermo la creazione online in stato di preparazione.').check()
 page.get_by_role('button',name='Crea campagna',exact=True).click()
 page.get_by_role('heading',name='Bozza R2',exact=True).wait_for()
 assert page.evaluate("requests.length===1 && requests[0].action==='create' && requests[0].project.title==='Bozza R2'")
 page.evaluate('requests.length=0;restartCreation()')
 page.get_by_role('button',name='Importa progetto JSON').click()
 editor.locator('#message').filter(has_text='Seleziona Importa JSON').wait_for()
 editor.locator('#importDraftFile').set_input_files({'name':'model.json','mimeType':'application/json','buffer':json.dumps(project).encode()})
 try:
  editor.locator('#message').filter(has_text='Modello importato').wait_for()
 except Exception as exc:
  raise AssertionError('Esito import: '+editor.locator('#message').inner_text()) from exc
 editor.locator('#continueOnline').click()
 page.get_by_role('heading',name='Impostazioni campagna narrativa').wait_for()
 assert page.evaluate('requests.length===0')
 page.get_by_label('Confermo la creazione online in stato di preparazione.').check();page.get_by_role('button',name='Crea campagna',exact=True).click();page.get_by_role('alert').wait_for();assert 'Operazione non verificata' in page.get_by_role('alert').inner_text();page.get_by_role('button',name='Crea campagna',exact=True).click();page.get_by_role('heading',name=project['title'],exact=True,level=2).wait_for();assert page.evaluate("requests.filter(r=>r.action==='create').map(r=>r.requestId)")[0]==page.evaluate("requests.filter(r=>r.action==='create').map(r=>r.requestId)")[1]
 page.get_by_role('button',name='Percorso narrativo',exact=True).click()
 # The graph is contained, clickable and uses integrated imagery, with accessible details.
 assert page.locator('.cp-story-node').count()==6;assert page.locator('.cp-story-node img').count()==6
 assert (site/'assets/images/campaign/battles.jpg').is_file()
 page.get_by_role('button',name='Il passo conteso',exact=True).click();assert page.evaluate("document.activeElement.dataset.storyDetail==='passo'")
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 page.get_by_role('button',name='Gestisci campagna',exact=True).click()
 page.get_by_role('button',name='Pubblica nuova revisione').click()
 page.locator('input[type=file]').set_input_files({'name':'model.json','mimeType':'application/json','buffer':json.dumps(project).encode()})
 page.get_by_label('Confermo la sostituzione del progetto in preparazione.').check()
 page.get_by_role('button',name='Salva nuova revisione').click();page.get_by_text('Versione 2',exact=False).wait_for()
 assert page.evaluate("requests.filter(r=>r.action==='revise').length===1")
 page.get_by_role('button',name='Genera invito').click();page.get_by_label('Codice invito (condividilo solo con il destinatario)').wait_for();code=page.get_by_label('Codice invito (condividilo solo con il destinatario)').input_value();assert code=='a'*32+'.'+'b'*32
 page.get_by_role('button',name='Torna alle narrative').click();page.get_by_role('button',name='Entra con invito').click();page.get_by_label('Codice invito',exact=True).fill(code);page.get_by_role('button',name='Entra',exact=True).click();page.get_by_role('button',name='Percorso narrativo',exact=True).click();page.get_by_text('Rivelazione progressiva',exact=False).wait_for();assert page.get_by_role('button',name='Genera invito').count()==0
 assert page.locator('#host article').count()==1;assert page.locator('.cp-story-node').count()==1;assert page.locator('.cp-story-board path').count()==0;assert page.get_by_role('button',name='Pubblica nuova revisione').count()==0;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1');page.get_by_role('button',name='Torna alle campagne').click();assert page.evaluate('window.back===true');assert page.locator('#host').inner_text()=='';assert not errors,errors
 ctx.close();browser.close()
print('NARRATIVE PREPARATION MOBILE: create/retry same ID, invite, join, progressive view, exit; no external requests — passed')
# N3C3B: synthetic two-account workflow exercising the actual UI forms.
portable=json.loads(subprocess.check_output(['node','-e',"const C=require('./www/js/campaign-company.js');console.log(JSON.stringify(C.portable(C.snapshot(C.starter('Compagnia JSON','Minas_Tirith')),1)))"],text=True))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',accept_downloads=True);ctx.route('**/*',lambda route:route.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><section id="bcCampaignPreview" class="cp-workspace"><main><section id="host"></section></main></section>')
 page.add_style_tag(path=str(site/'css/campaign.css'))
 for name in ['custom-scenarios.js','campaign-company.js','campaign-narrative.js','campaign-navigation.js','campaign-narrative-online.js']:page.add_script_tag(path=str(site/'js'/name))
 page.evaluate('''({p,file})=>{const id='a'.repeat(32),snapshotId='b'.repeat(32);let uid='player',revision=3,pending=null,approved=null,decision=null;const r=file.armies[0];window.requests=[];
 const dto=()=>{const owner=uid==='owner';return {id,mode:'narrative',revision,status:'preparation',role:owner?'admin':'player',isOwner:owner,isPlayer:!owner,counts:{players:1,good:approved?1:0,evil:0},view:owner?{visibility:'full',project:p,current:p.root}:{visibility:'progressive',title:p.title,revision:1,current:p.root,nodes:p.nodes.filter(n=>n.id===p.root).map(({next,outcomes,...n})=>n)},ownCompany:owner?null:approved,ownProposal:owner?null:pending,enrollment:{origins:!owner&&!pending?['new','existing']:[],side:approved?.side??null,newRequiresReview:true},ownDecision:owner?null:decision,settings:owner?{spectators:false}:undefined,ownerUid:owner?'owner':undefined,members:owner?[{uid:'owner',state:'active',kind:'organizer',admin:true,company:null},{uid:'player',state:'active',kind:'player',admin:false,company:approved}]:undefined,proposals:owner&&pending?[pending]:[],audit:owner?[]:undefined,delegations:owner?[]:undefined}};
 const request=async d=>{requests.push({uid,...d});if(d.action==='list')return {items:[{id,title:p.title,mode:'narrative',status:'preparation',role:uid==='owner'?'admin':'player',revision}],next:null};if(d.action==='read')return dto();if(d.action==='foundationCatalog')return {factions:[{id:'Minas_Tirith',side:'good'},{id:'Mordor',side:'evil'}]};if(d.action==='foundationOptions')return {troops:[0,1,2,3].map(index=>({index,model:'Warrior '+index,eligible:true})),paths:['Combat','March']};if(d.revision!==undefined&&d.revision!==revision)throw Error('Revisione non valida');if(d.action==='stageNew'||d.action==='stageExisting'){if(uid!=='player'||pending)throw Error('Non consentito');if(d.action==='stageNew'&&new Set(d.command.map(x=>x.index)).size!==3)throw Error('Duplicati');if(d.action==='stageExisting'&&d.file.armies[0].name!==r.name)throw Error('File errato');pending={uid:'player',snapshotId,previous:null,origin:d.action==='stageNew'?'new':'existing',faction:'Minas_Tirith',side:'good',revision:1};revision++;return {snapshotId,revision:1,campaignRevision:revision,status:'pending'}}if(d.action==='withdraw'){pending=null;revision++;return dto()}if(d.action==='pendingRoster'){if(!pending||d.snapshotId!==snapshotId)throw Error('Non disponibile');return {snapshotId,origin:pending.origin,roster:r}}if(d.action==='review'){if(uid!=='owner'||!pending||d.snapshotId!==snapshotId)throw Error('Non consentito');decision={action:d.decision,reason:d.reason};if(d.decision==='approved')approved={snapshotId,revision:1,faction:'Minas_Tirith',side:'good'};pending=null;revision++;return dto()}if(d.action==='ownRoster')return {revision:1,side:'good',roster:r};throw Error('unexpected '+d.action)};
 window.switchRole=next=>{window.pane?.dispose();uid=next;window.pane=BCNarrativeOnline.create({host:document.querySelector('#host'),request,uid,alive:()=>true,onBack:()=>{}})};switchRole('player') }''',{'p':project,'file':portable})
 page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='La mia compagnia',exact=True).click();page.get_by_role('button',name='Fonda compagnia').click();page.get_by_role('button',name='Scegli eroi').click();page.get_by_label('Nome compagnia').fill('Nuova compagnia');page.locator('select[name=index1]').select_option('0');page.get_by_label('Confermo la fondazione della copia indipendente.').check();page.get_by_role('button',name='Fonda e iscrivi').click();page.get_by_role('alert').wait_for();assert 'distinti' in page.get_by_role('alert').inner_text();page.locator('select[name=index1]').select_option('1');page.get_by_role('button',name='Fonda e iscrivi').click();page.get_by_text('Proposta in attesa di approvazione indipendente.').wait_for();page.get_by_role('button',name='Ritira proposta').click();page.get_by_label('Confermo l’operazione.').check();page.get_by_role('button',name='Conferma',exact=True).click()
 page.get_by_role('button',name='Importa compagnia da JSON').click();page.locator('input[type=file]').set_input_files({'name':'company.json','mimeType':'application/json','buffer':json.dumps(portable).encode()});page.get_by_role('button',name='Mostra anteprima').click();page.get_by_role('heading',name='Anteprima compagnia importata').wait_for();assert page.get_by_text('Heavy Armour',exact=False).count()>0;page.get_by_label('Confermo l’invio in convalida.').check();page.get_by_role('button',name='Invia in convalida').click();page.get_by_text('Proposta in attesa di approvazione indipendente.').wait_for();page.get_by_role('button',name='Consulta la proposta').click();page.get_by_text('Non puoi convalidare questa proposta.').wait_for();assert page.get_by_role('button',name='Conferma decisione').count()==0
 page.evaluate("switchRole('owner')");page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Gestisci campagna',exact=True).click();page.get_by_role('button',name='Consulta proposta').click();page.get_by_role('heading',name='Compagnia proposta').wait_for();page.locator('#narrative-review-decision').select_option('rejected');page.get_by_label('Ho verificato la copia e confermo la decisione.').check();page.get_by_role('button',name='Conferma decisione').click();page.get_by_role('alert').wait_for();page.get_by_label('Motivazione (obbligatoria per il rifiuto)').fill('Controllare equipaggiamento');page.get_by_role('button',name='Conferma decisione').click();page.get_by_text('Nessuna proposta in attesa.').wait_for()
 page.evaluate("switchRole('player')");page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='La mia compagnia',exact=True).click();page.get_by_text('Ultima proposta rifiutata: Controllare equipaggiamento').wait_for();page.get_by_role('button',name='Importa compagnia da JSON').click();page.locator('input[type=file]').set_input_files({'name':'company.json','mimeType':'application/json','buffer':json.dumps(portable).encode()});page.get_by_role('button',name='Mostra anteprima').click();page.get_by_label('Confermo l’invio in convalida.').check();page.get_by_role('button',name='Invia in convalida').click();page.get_by_text('Proposta in attesa di approvazione indipendente.').wait_for()
 page.evaluate("switchRole('owner')");page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Gestisci campagna',exact=True).click();page.get_by_role('button',name='Consulta proposta').click();page.get_by_label('Ho verificato la copia e confermo la decisione.').check();page.get_by_role('button',name='Conferma decisione').click();page.get_by_text('Nessuna proposta in attesa.').wait_for();page.evaluate("switchRole('player')");page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='La mia compagnia',exact=True).click();page.get_by_role('button',name='Consulta copia').click();page.get_by_role('button',name='Esporta compagnia JSON').wait_for();assert page.get_by_text('Heavy Armour',exact=False).count()>0
 with page.expect_download() as download:page.get_by_role('button',name='Esporta compagnia JSON').click()
 exported=json.loads(Path(download.value.path()).read_text());assert exported['app']=='lotr-bc-roster' and len(exported['armies'])==1 and exported['armies'][0]['name']=='Compagnia JSON';assert page.evaluate("requests.filter(r=>r.action==='review').every(r=>r.uid==='owner')");assert not errors,errors
 ctx.close();browser.close()
print('NARRATIVE ENROLLMENT MOBILE: foundation, duplicate check, withdraw, import preview, independent rejection and approval, portable export — passed')

# Active fixture UI (synthetic transport, two role switches, no network).
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');ctx.route('**/*',lambda route:route.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><section id="bcCampaignPreview" class="cp-workspace"><main><section id="host"></section></main></section>')
 page.add_style_tag(path=str(site/'css/campaign.css'))
 for name in ['custom-scenarios.js','campaign-narrative.js','campaign-navigation.js','campaign-narrative-online.js']:page.add_script_tag(path=str(site/'js'/name))
 page.evaluate('''p=>{const id='a'.repeat(32),mid='b'.repeat(32);let uid='owner',active=false,revision=1,slot={number:1,status:'open'};const pair={good:{uid:'player',faction:'Minas_Tirith'},evil:{uid:'other',faction:'Mordor'}};const side=()=>uid==='player'?'good':uid==='other'?'evil':null;
 const dto=()=>({id,mode:'narrative',revision,status:active?'active':'preparation',activeEnabled:true,role:uid==='owner'?'admin':uid==='observer'?'observer':'player',isOwner:uid==='owner',isPlayer:!!side(),counts:{players:2,good:1,evil:1},view:uid==='owner'?{visibility:'full',project:p,current:p.root}:{visibility:'progressive',title:p.title,revision:1,current:p.root,nodes:p.nodes.filter(n=>n.id===p.root).map(({next,outcomes,...n})=>n)},settings:{lateJoin:false},enrollment:{origins:[]},members:[],proposals:[],nodeId:p.root,pairing:'free',scenarioPolicy:{mode:'standard',allowFixtureOverride:false},canPropose:!!side()&&slot.status==='open',pairOptions:side()?[pair]:[],slots:[uid==='owner'||side()?slot:{number:1,status:slot.status}],ownLock:side()&&slot.status==='reserved'?mid:null,cancelled:[]});
 const request=async d=>{if(d.action==='list')return {items:[{id,title:p.title,mode:'narrative',status:active?'active':'preparation',role:uid==='owner'?'admin':'player',revision}],next:null};if(d.action==='read')return dto();if(d.revision!==revision)throw Error('Stale');if(d.action==='activate'&&uid==='owner')active=true;else if(d.action==='proposeFixture'&&side()&&d.choice.goodUid==='player'&&d.choice.evilUid==='other')slot={number:1,status:'proposed',id:mid,good:'player',evil:'other',scenario:{mode:'standard',index:1},accept:{good:null,evil:null},cancel:{good:null,evil:null}};else if(d.action==='consentFixture'&&side()&&d.matchId===mid){slot.accept[side()]=revision;if(slot.accept.good&&slot.accept.evil)slot.status='reserved'}else if(d.action==='cancelFixture'&&side()&&d.matchId===mid){slot.cancel[side()]=revision;if(slot.cancel.good&&slot.cancel.evil)slot={number:1,status:'open'}}else throw Error('Unauthorized');revision++;return dto()};
 window.switchRole=next=>{window.pane?.dispose();uid=next;window.pane=BCNarrativeOnline.create({host:document.querySelector('#host'),request,uid,alive:()=>true,onBack:()=>{}})};switchRole('owner')}''',project)
 def enter(who):
  page.evaluate('switchRole('+json.dumps(who)+')');page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Incontri',exact=True).click()
 page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Gestisci campagna',exact=True).click();page.get_by_role('button',name='Avvia campagna').click();page.get_by_label('Confermo l’avvio.').check();page.get_by_role('button',name='Avvia',exact=True).click();page.get_by_text('Battaglia 1 · Disponibile').wait_for()
 enter('player');page.get_by_role('button',name='Proponi abbinamento').click();page.locator('select[name=pair]').select_option('0');page.get_by_label('Confermo la proposta (non è ancora una prenotazione).').check();page.get_by_role('button',name='Proponi',exact=True).click();page.get_by_text('Battaglia 1 · Proposta in attesa').wait_for()
 page.get_by_role('button',name='Conferma incontro').click();page.get_by_label('Confermo.',exact=True).check();page.get_by_role('button',name='Conferma',exact=True).click();page.get_by_text('Consenso Bene: Sì · Male: In attesa').wait_for()
 enter('other');page.get_by_role('button',name='Conferma incontro').click();page.get_by_label('Confermo.',exact=True).check();page.get_by_role('button',name='Conferma',exact=True).click();page.get_by_text('Battaglia 1 · Prenotata').wait_for()
 enter('observer');assert page.get_by_role('button',name='La mia compagnia',exact=True).count()==0;assert page.get_by_role('button',name='Gestisci campagna',exact=True).count()==0;page.get_by_text('Battaglia 1 · Prenotata').wait_for();assert page.get_by_role('button',name='Richiedi annullamento').count()==0;assert page.get_by_text('Consenso Bene:',exact=False).count()==0
 enter('player');page.get_by_role('button',name='Richiedi annullamento').click();page.get_by_label('Confermo.',exact=True).check();page.get_by_role('button',name='Conferma',exact=True).click();page.get_by_text('Annullamento richiesto:',exact=False).wait_for()
 enter('other');page.get_by_role('button',name='Richiedi annullamento').click();page.get_by_label('Confermo.',exact=True).check();page.get_by_role('button',name='Conferma',exact=True).click();page.get_by_text('Battaglia 1 · Disponibile').wait_for();assert not errors,errors
 ctx.close();browser.close()
print('NARRATIVE ACTIVE MOBILE: activation, proposal, distinct consents, observer privacy, mutual cancellation — passed')

# N4C3B: two actual opaque game-engine frames, with actual Worker handler
# and CAS repository via a local JSON-lines harness (no remote traffic).
server=subprocess.Popen(['node','scripts/test-campaign-story-room-browser-server.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
try:
 fixture=json.loads(server.stdout.readline())
 rooms={}
 def send(uid,body):
  server.stdin.write(json.dumps({'uid':uid,'body':body})+'\n');server.stdin.flush()
  r=json.loads(server.stdout.readline())
  if body['action']=='openBattleRoom' and r['status']==200:rooms[uid]=r['result']
  return r
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
  clients={}
  for uid in ['player','other']:
   ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
   page=ctx.new_page();page.on('dialog',lambda dialog:dialog.accept())
   def route_for(uid):
    def route_game(route):
     url=urlparse(route.request.url)
     if url.netloc!='narrative.test':return route.abort()
     if url.path=='/narrative-api':
      body=route.request.post_data_json;r=send(uid,body)
      if body['action'] in ('commitBattleOnline','commitBattleOffline','declareBattleOffline') or r['status']!=200:print('SYNTHETIC API',uid,body['action'],r['status'],r.get('code',''),flush=True)
      return route.fulfill(status=r['status'],content_type='application/json',body=json.dumps(r))
     if url.path=='/':return route.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width, initial-scale=1"><section id="bcCampaignPreview" class="cp-workspace"><main><section id="host"></section></main></section>')
     file=site/url.path.lstrip('/')
     return route.fulfill(path=str(file)) if file.is_file() else route.abort()
    return route_game
   ctx.route('**/*',route_for(uid));page.goto('https://narrative.test/')
   page.add_style_tag(path=str(site/'css/campaign.css'))
   for name in ['custom-scenarios.js','campaign-company.js','campaign-narrative.js','campaign-friendly-bridge.js','campaign-friendly-mount.js','campaign-navigation.js','campaign-narrative-online.js']:page.add_script_tag(path=str(site/'js'/name))
   page.evaluate('''uid=>{const wait=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...a)=>wait(fn,ms===12000?700:ms,...a);localStorage.setItem('test-personal','preserve');window.pane=BCNarrativeOnline.create({host:document.querySelector('#host'),uid,alive:()=>true,onBack:()=>{},request:async d=>{const r=await fetch('/narrative-api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}),v=await r.json();if(!r.ok)throw Error('API '+r.status+' '+d.action);return v.result}})}''',uid)
   clients[uid]=page
  a,b=clients['player'],clients['other']
  a.get_by_role('button',name='Apri campagna').click();a.get_by_role('button',name='Incontri',exact=True).click()
  a.get_by_role('button',name='Avvia battaglia online').click()
  a.get_by_role('button',name='Battaglia e dopobattaglia').click()
  a.get_by_role('button',name='Apri battaglia online').click()
  b.get_by_role('button',name='Apri campagna').click();b.get_by_role('button',name='Incontri',exact=True).click()
  b.get_by_role('button',name='Battaglia e dopobattaglia').click()
  b.get_by_role('button',name='Apri battaglia online').click()
  fa=a.frame_locator('iframe[title="Battaglia narrativa"]');fb=b.frame_locator('iframe[title="Battaglia narrativa"]')
  for pg,frame in [(a,fa),(b,fb)]:
   frame.locator('#friendly-status').filter(has_text='Battaglia ufficiale').wait_for(timeout=30000)
   assert pg.locator('iframe').bounding_box()['height']>=440
   assert pg.locator('iframe').element_handle().content_frame().evaluate("origin==='null'")
  fa.locator('[data-bc-lobby="prepare"]').click(timeout=30000)
  cp=rooms['player']['state'];delta=cp['hostCompany']['rating']-cp['guestCompany']['rating']
  chooser=fa if abs(delta)<15 or delta<0 else fb
  chooser.locator('[data-bc-lobby="adv:'+('none' if abs(delta)<15 else 'infl')+'"]').click(timeout=30000)
  fa.locator('[data-bc-lobby="scenario:assigned"]').click(timeout=30000)
  fa.locator('[data-bc-lobby="ready"]').click(timeout=30000);fb.locator('[data-bc-lobby="ready"]').click(timeout=30000)
  fa.locator('[data-bc-lobby="match:start"]').click(timeout=30000)
  fa.locator('[data-bc-online-criterion="0"]').select_option('3',timeout=30000)
  fb.locator('.bc-scenario-totals').filter(has_text='0 – 3').wait_for(timeout=30000)
  fb.locator('[data-bc-online-criterion="2"]').select_option('2',timeout=30000)
  fa.locator('.bc-scenario-totals').filter(has_text='3 – 2').wait_for(timeout=30000)
  for frame in [fa,fb]:
   mvp=frame.locator('input[data-bx="h.0.3"]')
   mvp.evaluate("e=>{let p=e.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}}")
   frame.locator('label:has(input[data-bx="h.0.3"])').click();frame.locator('[data-bc-mvp-status]').filter(has_text='✓ MVP').wait_for()
  fa.locator('[data-bc-lobby="match:finish"]').click()
  fb.locator('[data-bc-lobby="match:cancel"]').wait_for(timeout=30000)
  fb.locator('[data-bc-lobby="match:finish"]').click()
  for pg,frame in [(a,fa),(b,fb)]:
   frame.locator('[data-bc-lobby="match:apply"]').click(timeout=30000)
   frame.locator('#bcPostStatus').filter(has_text='Bozza locale salvata').wait_for(timeout=30000)
   frame.locator('[data-bc-lobby="match:post-commit"]').click()
   frame.get_by_role('dialog').get_by_role('button',name='Conferma',exact=True).click()
   try:pg.get_by_text('Dopobattaglia registrato · Revisione 2',exact=False).wait_for(timeout=30000)
   except Exception:
    print('SYNTHETIC POST STATUS',pg.locator('body').inner_text()[:1000],frame.locator('body').inner_text()[-1800:] if pg.locator('iframe').count() else 'frame closed',flush=True)
    raise
   assert pg.evaluate("localStorage.getItem('test-personal')==='preserve'")
  for uid,pg in clients.items():
   r=send(uid,{'action':'read','id':fixture['id']})
   assert r['result']['slots'][0]['status']=='completed' and r['result']['ownCompany']['revision']==2
   pg.context.close()
  browser.close()
 print('NARRATIVE REAL ENGINE MOBILE: two sandboxed clients, fixed setup, scores, MVP, official result, independent postbattle receipts — passed')
finally:
 server.terminate();server.wait(timeout=5)

# N4C3B offline: real narrative API supplies the frozen packages; the actual
# scheduled sandbox computes postbattle while disconnected, then the narrative
# UI declares/commits those locally saved results. No synthetic history rows.
server=subprocess.Popen(['node','scripts/test-campaign-story-room-browser-server.mjs','--offline'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
try:
 fixture=json.loads(server.stdout.readline())
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
  clients={}
  for uid in ['player','other']:
   ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
   page=ctx.new_page();page.on('dialog',lambda dialog:dialog.accept())
   ctx.route('**/*',route_for(uid));page.goto('https://narrative.test/')
   page.add_style_tag(path=str(site/'css/campaign.css'))
   for name in ['custom-scenarios.js','campaign-company.js','campaign-narrative.js','campaign-ranking.js','campaign-friendly-bridge.js','campaign-friendly-mount.js','campaign-offline.js','campaign-navigation.js','campaign-narrative-online.js']:page.add_script_tag(path=str(site/'js'/name))
   page.evaluate('''pkg=>{localStorage.setItem('test-personal','preserve');window.startPane=()=>{window.pane?.dispose();window.pane=BCNarrativeOnline.create({host:document.querySelector('#host'),uid:pkg.uid,alive:()=>true,onBack:()=>{},onOffline:()=>BCCampaignOffline.open({uid:pkg.uid,verified:true}),request:async d=>{const r=await fetch('/narrative-api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}),v=await r.json();if(!r.ok)throw Error('API '+r.status+' '+d.action);return v.result}})};BCCampaignOffline.createStore(localStorage,pkg.uid).save(pkg);startPane()}''',fixture['packages'][uid])
   clients[uid]=page
   page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Incontri',exact=True).click();page.get_by_role('button',name='Battaglia e dopobattaglia').click();page.get_by_role('button',name='Apri pacchetti offline').click()
   page.get_by_role('button',name='Consulta copia').click();page.get_by_role('button',name='Apri battaglia offline / Riprendi bozza').click()
   frame=page.frame_locator('#bcCampaignOffline iframe');frame.get_by_text('Bozza ufficiale offline ·',exact=False).wait_for(timeout=30000);frame.get_by_text('Bozza locale salvata',exact=False).wait_for()
   ctx.set_offline(True)
   child=page.locator('#bcCampaignOffline iframe').element_handle().content_frame()
   assert child.evaluate("origin==='null'")
   child.evaluate("S.adv={kind:'none',opp:BCCampaignOfflineOpponentRating,mine:rH()+rT()+rW(),diff:0}")
   frame.locator('#tgo').click();assert frame.locator('#bcScenarioSelect').is_disabled();assert frame.locator('#bcScenarioSelect').input_value()=='Chance Encounter';frame.get_by_role('button',name='Inizia battaglia',exact=True).click()
   child.evaluate('score=>{S.sc=score;S.h[0].bx=[false,false,false,true];save()}',[3,2] if uid=='player' else [2,3])
   page.get_by_role('button',name='Esci e salva').click();page.get_by_text('Copia prenotata · Non convalidata online',exact=True).wait_for()
   ctx.set_offline(False);page.get_by_role('button',name='Apri battaglia offline / Riprendi bozza').click();frame.get_by_text('Bozza ufficiale offline ·',exact=False).wait_for()
   child=page.locator('#bcCampaignOffline iframe').element_handle().content_frame();assert child.evaluate('S.sc')==([3,2] if uid=='player' else [2,3])
   ctx.set_offline(True);assert child.evaluate('endBattle()') is not False
   frame.get_by_text('Bozza locale salvata',exact=False).wait_for();page.get_by_role('button',name='Esci e salva').click();page.get_by_text('Copia prenotata · Non convalidata online',exact=True).wait_for();page.get_by_role('button',name='Torna alle armate').click()
   ctx.set_offline(False);page.evaluate('startPane()');page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Incontri',exact=True).click();page.get_by_role('button',name='Battaglia e dopobattaglia').click();page.get_by_role('button',name='Conferma il mio risultato').click()
  for uid,page in clients.items():
   page.evaluate('startPane()');page.get_by_role('button',name='Apri campagna').click();page.get_by_role('button',name='Incontri',exact=True).click();page.get_by_role('button',name='Battaglia e dopobattaglia').click();page.get_by_role('button',name='Registra dopobattaglia').click();page.get_by_role('button',name='Battaglia e dopobattaglia').click();page.get_by_text('Dopobattaglia registrato · Revisione 2',exact=False).wait_for(timeout=30000)
   assert page.evaluate("localStorage.getItem('test-personal')==='preserve'")
   page.context.close()
  browser.close()
 print('NARRATIVE REAL ENGINE OFFLINE: two frozen packages, offline checkpoint and resume, real history, reciprocal declarations and independent postbattle receipts — passed')
finally:
 server.terminate();server.wait(timeout=5)

# N6A: actual unified campaign workspace, isolated origin intercepted entirely.
# No live calls, credentials, or real Firebase state.
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 def unified_route(route):
  u=urlparse(route.request.url)
  if u.netloc not in ['lotr-bc-campagne-test.artfulcardinal128.chatgpt.site','unified-other.test']:return route.abort()
  if u.path=='/':return route.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>')
  f=site/u.path.lstrip('/')
  return route.fulfill(path=str(f)) if f.is_file() else route.abort()
 ctx.route('**/*',unified_route)
 def launch(origin):
  page.goto(origin)
  page.add_style_tag(path=str(site/'css/campaign.css'))
  for name in ['custom-scenarios.js','campaign-company.js','campaign-narrative.js','campaign-navigation.js','campaign-narrative-online.js','campaign-cloud-ui.js','campaign-qr.js']:page.add_script_tag(path=str(site/'js'/name))
  page.evaluate('''p=>{const id='a'.repeat(32),code=id+'.'+'b'.repeat(32);window.requests=[];window.ordinary=[];window.failList=false;window.failJoin=false;window.roleOverride=null;window.denyRead=false;
   const dto={id,mode:'narrative',revision:1,status:'preparation',role:'admin',isOwner:true,isPlayer:false,counts:{players:0,good:0,evil:0},view:{visibility:'full',project:p,current:p.root},settings:{spectators:false},members:[],proposals:[]};
   const row=(id,title,status)=>({id,title,status,mode:'narrative',revision:1,role:'admin'});
   const cloud={listWithUnavailable:async()=>({rows:[{id:'regular',meta:{name:'Libera di prova',mode:'free',status:'active'}},{id:'turns',meta:{name:'Turni di prova',mode:'turns',status:'preparation'}}],unavailable:[]}),join:async c=>{ordinary.push(c);throw Error('Invito ordinario di prova')},dispose:()=>{}};
   const request=async d=>{requests.push(d);if(d.action==='list'){if(failList)throw Error('test');return d.offset===0?{items:[row(id,'Narrativa attiva','active'),row('c'.repeat(32),'Narrativa conclusa','completed')],next:5}:{items:[row('d'.repeat(32),'Narrativa futura','preparation')],next:null}}if(d.action==='invite')return {code,view:dto};if(d.action==='join'&&failJoin)throw Error('Invito non verificato');if(d.action==='read'&&denyRead)throw Error('Accesso non disponibile');if(d.action==='read')return roleOverride?{...dto,...roleOverride}:dto;if(d.action==='join')return dto;throw Error('unexpected '+d.action)};
   window.campaign= BCCampaignCloudUI.create({cloud,transport:{dispose:()=>{}},uid:'test-owner',label:'Test',rosterSource:()=>{},narrativeRequest:request});campaign.open();
  }''',project)
 launch('https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/')
 active=page.locator('[data-campaign-group=active]')
 active.get_by_text('Libera di prova').wait_for();active.get_by_text('Narrativa attiva').wait_for()
 assert page.get_by_role('button',name='Apri campagne narrative').count()==0
 page.get_by_role('button',name='Carica altre campagne narrative').click()
 page.locator('[data-campaign-group=other] summary').click()
 page.get_by_text('Narrativa futura').wait_for();page.get_by_text('Turni di prova').wait_for()
 page.locator('[data-campaign-group=archive] summary').click();page.get_by_text('Narrativa conclusa').wait_for()
 active.locator('[data-campaign-mode=narrative]').get_by_role('button',name='Apri campagna').click()
 page.get_by_role('heading',name='Panoramica campagna',exact=True,level=2).wait_for()
 assert page.get_by_role('button',name='Torna alle narrative').count()==0
 nav=page.locator('#bcCampaignPreview > nav')
 assert nav.is_visible() and nav.locator('button:not([hidden])').count()==6
 assert nav.evaluate("n=>getComputedStyle(n).flexWrap==='nowrap' && new Set([...n.querySelectorAll('button:not([hidden])')].map(e=>Math.round(e.getBoundingClientRect().top))).size===1")
 assert page.get_by_role('button',name='La mia compagnia',exact=True).count()==0
 assert page.get_by_role('button',name='Classifica',exact=True).count()==0
 assert page.get_by_role('button',name='Notifiche',exact=True).count()==0
 count=page.evaluate('requests.length')
 page.get_by_role('button',name='Percorso narrativo',exact=True).click()
 page.locator('.cp-story-node').first.wait_for()
 assert page.get_by_role('button',name='Pubblica nuova revisione').count()==0
 page.get_by_role('button',name='Gestisci campagna',exact=True).click()
 assert page.locator('.cp-story-node').count()==0
 assert page.evaluate('requests.length')==count
 # N7D: foreground revalidates once, drops privileged tabs and resolves the
 # previous section safely. A failed read must never retain the old projection.
 page.evaluate('''() => {roleOverride={role:'observer',isOwner:false,isPlayer:false};Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;}''')
 page.get_by_role('heading',name='Panoramica campagna',exact=True,level=2).wait_for()
 assert page.get_by_role('button',name='Gestisci campagna',exact=True).count()==0
 assert page.evaluate('requests.length')==count+1
 assert 'Osservatore' in page.locator('[data-campaign-role]').inner_text()
 page.evaluate('roleOverride=null')
 page.get_by_role('button',name='Ricarica',exact=True).click()
 page.get_by_role('button',name='Gestisci campagna',exact=True).wait_for()
 page.get_by_role('button',name='Gestisci campagna',exact=True).click()
 page.evaluate('denyRead=true')
 page.get_by_role('button',name='Ricarica',exact=True).click()
 page.get_by_role('alert').filter(has_text='Accesso non disponibile').wait_for()
 assert not nav.is_visible()
 page.evaluate('denyRead=false')
 page.get_by_role('button',name='Ricarica campagna',exact=True).click()
 page.get_by_role('button',name='Genera invito').wait_for()
 print('N7D NARRATIVE ROLE REFRESH PASSED',flush=True)
 page.get_by_role('button',name='Genera invito').click()
 link=page.get_by_label('Link invito',exact=True)
 link.wait_for()
 assert link.input_value()=='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/#campaign-invite='+'a'*32+'.'+'b'*32
 page.wait_for_function("document.querySelector('canvas[aria-label=\"QR invito\"]').width===256")
 assert page.evaluate("requests.filter(x=>x.action==='invite').length===1")
 page.get_by_role('button',name='Torna alle campagne',exact=True).click()
 active.get_by_text('Narrativa attiva').wait_for()
 page.get_by_role('button',name='Crea campagna').click()
 page.locator('select[name=mode]').select_option('narrative')
 page.get_by_role('button',name='Crea da zero').wait_for()
 page.get_by_role('button',name='Torna alle campagne',exact=True).click()
 active.get_by_text('Narrativa attiva').wait_for()
 page.get_by_role('button',name='Entra con invito',exact=True).click()
 page.get_by_label('Codice o link').fill('a'*32+'.'+'b'*32)
 page.get_by_role('button',name='Accetta invito').click()
 page.get_by_role('heading',name='Panoramica campagna',exact=True,level=2).wait_for()
 assert page.evaluate("requests.filter(x=>x.action==='join').length===1 && ordinary.length===0")
 page.evaluate("window.failList=true")
 page.get_by_role('button',name='Torna alle campagne',exact=True).click()
 page.get_by_text('Elenco narrativo non disponibile.',exact=False).wait_for()
 active.get_by_text('Libera di prova').wait_for()
 page.evaluate("window.failList=false")
 page.get_by_role('button',name='Riprova elenco narrativo').click()
 active.get_by_text('Narrativa attiva').wait_for()
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 launch('https://unified-other.test/')
 page.get_by_text('Libera di prova').wait_for()
 assert page.evaluate('requests.length===0')
 page.get_by_role('button',name='Crea campagna').click()
 assert page.locator('select[name=mode] option[value=narrative]').count()==0
 # N6B: deep link fills common form, consumes the fragment without a write,
 # failed join is recoverable and never auto-replayed.
 launch('https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?test=1#campaign-invite='+'a'*32+'.'+'b'*32)
 page.get_by_label('Codice o link').wait_for()
 assert page.get_by_label('Codice o link').input_value()=='a'*32+'.'+'b'*32
 assert page.evaluate("location.hash==='' && location.search==='?test=1' && requests.length===0")
 page.evaluate("window.failJoin=true")
 page.get_by_role('button',name='Accetta invito').click()
 page.get_by_text('Invito non verificato',exact=True).wait_for()
 assert page.evaluate("requests.filter(x=>x.action==='join').length===1 && ordinary.length===0")
 page.get_by_role('button',name='Torna alle campagne',exact=True).click()
 active.get_by_text('Narrativa attiva').wait_for()
 page.get_by_role('button',name='Uscita modalità campagna').click()
 page.evaluate('campaign.open()')
 active.get_by_text('Narrativa attiva').wait_for()
 assert page.evaluate("requests.filter(x=>x.action==='join').length===1")
 assert not errors,errors
 ctx.close();browser.close()
 print('NARRATIVE UNIFIED HOME MOBILE: shared cards, pagination, direct open, creation, common invite, independent failure and isolated gate — passed')
