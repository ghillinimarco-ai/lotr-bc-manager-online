import {createAccountAuth,ACCOUNT_APP_NAME} from '../../src/account-auth.mjs';
import {getApps,initializeApp} from 'firebase/app';
import {getAuth,initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,browserSessionPersistence,onIdTokenChanged} from 'firebase/auth';
import {makeStoryClient} from '../../src/campaign-story-client.mjs';
const $=id=>document.getElementById(id),status=t=>{$('status').textContent=t};
let call,current,busy=false,account,auth,stopIdentity=()=>{},generation=0,authBusy=false;
const timed=(promise,ms=12000)=>new Promise((resolve,reject)=>{const id=setTimeout(()=>reject(Error('Tempo di attesa esaurito. Ricarica il collaudo o aprilo in Chrome.')),ms);Promise.resolve(promise).then(v=>{clearTimeout(id);resolve(v)},e=>{clearTimeout(id);reject(e)})});
function lock(message){stopIdentity();stopIdentity=()=>{};generation++;call=null;current=null;$('actions').hidden=true;$('admin').hidden=true;$('result').replaceChildren();$('projectId').value='';$('code').value='';status(message)}
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
function show(v){current=v;$('projectId').value=v.id;$('admin').hidden=!(v.role==='admin'&&v.status==='preparation');if(v.code)$('code').value=v.code;
 const box=$('result');box.replaceChildren();const h=document.createElement('h2');h.textContent=v.view.project?.title||v.view.title;box.append(h);
 const p=document.createElement('p');p.textContent=(v.role==='admin'?'Amministratore':'Giocatore')+' · '+v.status+' · Revisione archivio '+v.revision+' · '+v.view.visibility+' · '+(v.joined?'Partecipante iscritto':'In attesa di partecipante');box.append(p);
 const ul=document.createElement('ul');for(const n of v.view.project?.nodes||v.view.nodes){const li=document.createElement('li');li.textContent=n.title;ul.append(li)}box.append(ul);
}
function run(fn){return async()=>{if(busy)return;busy=true;const buttons=[...$('actions').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await fn()}catch(e){if(e.status===401||e.status===403){lock('Accesso non autorizzato o sessione scaduta. Cambia account e riprova.')}else status(e.message||'Operazione non verificata.')}finally{busy=false;buttons.forEach(b=>b.disabled=false)}}}
const send=async v=>{const g=generation;if(!call)throw Error('Sessione non disponibile.');const r=await call(v);if(g!==generation)throw Error('Account cambiato.');show(r);status('Operazione confermata.');return r};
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
function bindUser(user){
 lock('Verifica account…');$('loginForm').hidden=true;$('changeAccount').hidden=!user;
 if(!user){$('loginForm').hidden=false;status('Accedi con il tuo account Firebase di test.');return;}
 if(!user.verified){status('Account non verificato. Verifica la tua email nell’app o cambia account.');return;}
 const uid=user.uid,identityValid=()=>auth.currentUser?.uid===uid&&auth.currentUser.emailVerified===true&&!auth.currentUser.isAnonymous;
 call=makeStoryClient({config:globalThis.BCOnlineConfig,origin:location.origin,auth,uid,identityValid});
 if(!call||!identityValid())throw Error('Identità non valida.');
 stopIdentity=onIdTokenChanged(auth,u=>{if(!u||!identityValid()){lock('Account cambiato o revocato. Ricarica la pagina.');$('changeAccount').hidden=!u;$('loginForm').hidden=!!u;}});
 $('actions').hidden=false;status('Account di test: '+(user.displayName||user.email||'connesso')+'. Crea un progetto oppure apri un invito.');
}
$('loginForm').onsubmit=async e=>{e.preventDefault();if(authBusy||!account)return;authBusy=true;$('loginButton').disabled=true;const email=$('email').value.trim(),password=$('password').value;$('password').value='';status('Accesso in corso…');try{bindUser(await timed(account.login(email,password),20000))}catch(e){status('Accesso non riuscito. Controlla i dati o ricarica la pagina.');}finally{authBusy=false;$('loginButton').disabled=false}};
$('changeAccount').onclick=async()=>{if(authBusy||busy||!account)return;authBusy=true;lock('Disconnessione…');try{await timed(account.logout());bindUser(null)}catch(e){status('Disconnessione non verificata. Ricarica la pagina.')}finally{authBusy=false}};
async function start(){
 try{
  if(location.origin!==origin||globalThis.BCOnlineConfig?.projectId!=='lotr-bc-campaign-test')throw Error('Ambiente di test non valido.');
  const config=globalThis.BCOnlineConfig,existing=getApps().find(a=>a.name===ACCOUNT_APP_NAME);
  auth=existing?getAuth(existing):initializeAuth(initializeApp(config,ACCOUNT_APP_NAME),{persistence:[indexedDBLocalPersistence,browserLocalPersistence,browserSessionPersistence]});
  account=createAccountAuth(config);
  bindUser(await timed(account.ready()));
 }catch(e){status(e.message||'Servizio non disponibile. Ricarica la pagina.');}
 finally{globalThis.BCStoryProbeStarted=true;}
}
start();
