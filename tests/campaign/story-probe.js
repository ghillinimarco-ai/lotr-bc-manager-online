import {createAccountAuth,connectCampaignTest} from './js/online-sdk.mjs';
const $=id=>document.getElementById(id),status=t=>{$('status').textContent=t};
let call,current,busy=false;
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
function show(v){current=v;$('projectId').value=v.id;$('admin').hidden=!(v.role==='admin'&&v.status==='preparation');if(v.code)$('code').value=v.code;
 const box=$('result');box.replaceChildren();const h=document.createElement('h2');h.textContent=v.view.project?.title||v.view.title;box.append(h);
 const p=document.createElement('p');p.textContent=(v.role==='admin'?'Amministratore':'Giocatore')+' · '+v.status+' · Revisione archivio '+v.revision+' · '+v.view.visibility+' · '+(v.joined?'Partecipante iscritto':'In attesa di partecipante');box.append(p);
 const ul=document.createElement('ul');for(const n of v.view.project?.nodes||v.view.nodes){const li=document.createElement('li');li.textContent=n.title;ul.append(li)}box.append(ul);
}
function run(fn){return async()=>{if(busy)return;busy=true;const buttons=[...$('actions').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await fn()}catch(e){status(e.message||'Operazione non verificata.')}finally{busy=false;buttons.forEach(b=>b.disabled=false)}}}
const send=async v=>{const r=await call(v);show(r);status('Operazione confermata.');return r};
const requireCurrent=()=>{if(!current||current.id!==$('projectId').value.trim())throw Error('Apri prima il progetto.');return current};
function revised(){const v=requireCurrent();if(!v.view.project)throw Error('Amministratore richiesto.');const project=JSON.parse(JSON.stringify(v.view.project));project.revision++;const n=project.nodes.find(x=>x.type==='finale');n.title=('Finale revisionato '+project.revision);return {action:'revise',id:v.id,revision:v.revision,project}}
$('create').onclick=run(async()=>{if(confirm('Creare un nuovo progetto di prova isolato?')){const p=globalThis.BCNarrativeFixtures.sample();await send({action:'create',project:p})}});
$('createFull').onclick=run(async()=>{if(confirm('Creare un nuovo progetto di prova isolato?')){const p=globalThis.BCNarrativeFixtures.sample();p.visibility='full';await send({action:'create',project:p})}});
$('read').onclick=run(()=>send({action:'read',id:$('projectId').value.trim()}));
$('join').onclick=run(async()=>{await send({action:'join',code:$('code').value.trim()});$('code').value=''});
$('invite').onclick=run(()=>{const v=requireCurrent();return send({action:'invite',id:v.id,revision:v.revision})});
$('revise').onclick=run(()=>send(revised()));
$('race').onclick=run(async()=>{const req=revised(),pair=await Promise.allSettled([call(req),call(req)]);const good=pair.filter(x=>x.status==='fulfilled'),bad=pair.filter(x=>x.status==='rejected'&&x.reason.status===409);if(good.length!==1||bad.length!==1)throw Error('Esito non verificato: ricarica il progetto.');await send({action:'read',id:req.id});status('Concorrenza verificata: una sola modifica accettata, seconda rifiutata.');});
$('archive').onclick=run(async()=>{const v=requireCurrent();if(confirm('Archiviare solo questo progetto di prova?'))await send({action:'archive',id:v.id,revision:v.revision})});
try{
 if(location.origin!==origin||globalThis.BCOnlineConfig?.projectId!=='lotr-bc-campaign-test')throw Error('Ambiente di test non valido.');
 const account=createAccountAuth(globalThis.BCOnlineConfig),user=await account.ready();if(!user?.verified)throw Error('Accedi con un account di test nell’app e riapri questa pagina.');
 const session=await connectCampaignTest(globalThis.BCOnlineConfig,user.uid);if(!session.storyRequest)throw Error('Servizio non disponibile.');
 call=session.storyRequest;session.subscribeIdentity(valid=>{if(!valid){$('actions').hidden=true;$('result').replaceChildren();current=null;call=null;status('Account cambiato o revocato. Ricarica la pagina.')}});
 $('actions').hidden=false;status('Account di test verificato. Crea un progetto oppure apri un invito.');
}catch(e){status(e.message||'Servizio non disponibile.')}
