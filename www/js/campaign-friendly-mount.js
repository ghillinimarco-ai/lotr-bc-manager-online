/* Parent mount for the real campaign online session; keeps the same opaque
 * sandbox as the approved offline friendly engine. */
(function(root){
  'use strict';
  const base=['database','campaign-friendly','state-storage','advancement-data','advancement-promotions','advancement','rating','cards','battle','render','app','ring-inscription','company-init','roster-extensions','battle-extensions','navigation','graphics-effects','mfw-ui','faction-icons','interface-guards','custom-scenarios','custom-scenario-library','custom-scenario-editor','custom-scenario-library-ui','online-setup','post-battle'];
  const online=['online-company','online-match','online-units','campaign-friendly-bridge','online-lobby'];
  const css=['styles.css','css/navigation.css','css/effects.css','css/company.css','css/tablet.css','css/tutorial.css','css/online.css','css/campaign-friendly.css'];
  // Prefer the versioned offline shell, but retry a transient/missing cached
  // response directly against the same origin. Never execute an HTML fallback.
  async function readResource(path){
    const url=new URL(path,document.baseURI);
    if(url.origin!==location.origin)throw Error('Risorsa non valida.');
    const valid=async r=>{
      if(!r.ok)throw Error('HTTP '+r.status);
      const text=await r.text();
      if(!text.trim()||(!path.endsWith('.html')&&/^\s*(?:<!doctype html|<html|<head)/i.test(text))||
        (path.endsWith('.html')&&!text.includes('friendly-status')))throw Error('Contenuto non valido');
      return text;
    };
    try{return await valid(await fetch(url.href,{credentials:'same-origin'}));}catch(_){
      url.searchParams.set('bc-resource-retry','1');
      try{return await valid(await fetch(url.href,{credentials:'same-origin',cache:'reload'}));}
      catch(e){throw Error('Risorsa non disponibile: '+path+' ('+e.message+'). Riprova con connessione attiva; non cancellare i dati dell’app.');}
    }
  }
  async function mount(frame,copy,session=null,draftKey=null,commitContext=null,scheduled=null,inspection=false,gear=null){
    const networked=session!==null;
    if((gear&&!inspection)||(inspection&&(networked||scheduled))||(networked&&session?.temporary!==true)||copy?.temporary!==true||!frame?.isConnected||frame.getAttribute('sandbox')!=='allow-scripts')throw Error('Sessione o contenitore non valido.');
    const postContext=session?.official?{revision:copy.sourceRevision,faction:copy.roster.data.bc,commit:commitContext?.commit,onCommitted:commitContext?.onCommitted}:null;
    let post=null;
    try{if(postContext)post=root.BCCampaignFriendlyBridge.readPost(session,draftKey,postContext);}
    catch(e){await session.leave();throw Error('Bozza dopobattaglia non leggibile. Nessun dato è stato sovrascritto.');}
    const read=readResource;
    let template,sources,styles;
    try{[template,sources,styles]=await Promise.all([read('campaign-friendly.html'),Promise.all([...base,...(networked?online:[])].map(async n=>[n,await read('js/'+n+'.js')])),Promise.all(css.map(read))]);}
    catch(e){await session?.leave();throw e;}
    if(!frame.isConnected){await session?.leave();throw Error('Contenitore rimosso.');}
    const code=Object.fromEntries(sources),inline=s=>s.replace(/<\/script/gi,'<\\/script');
    const html=template.replace(/<link[^>]+rel="stylesheet"[^>]*>/g,'').replace('</head>',()=>'<style>'+styles.join('\n').replace(/<\/style/gi,'<\\/style')+'</style></head>').replace(/<script src="js\/database.js"><\/script><script src="js\/campaign-friendly.js"><\/script>/,()=>'<script>'+inline(code.database)+'</script><script>'+inline(code['campaign-friendly'])+'</script>');
    let attached=null,disposed=false,timer,ready,failed=false;
    const cleanup=new MutationObserver(()=>{if(!frame.isConnected)dispose().catch(()=>{});});
    const dispose=async()=>{
      if(disposed)return;disposed=true;clearTimeout(timer);root.removeEventListener('message',ready);cleanup.disconnect();
      if(attached)await attached.dispose();else await session?.leave();
    };
    cleanup.observe(document.body,{childList:true,subtree:true});
    ready=e=>{
      if(disposed||e.source!==frame.contentWindow||e.origin!=='null'||e.data?.type!=='bc-friendly-ready')return;
      root.removeEventListener('message',ready);clearTimeout(timer);
      try{
        if(networked){
          const channel=new MessageChannel();
          let draft=null;
          if(session.official){
            try{const saved=JSON.parse(root.localStorage.getItem(draftKey)||'null');if(saved?.id===session.snapshot()?.match?.id)draft=saved;}catch(_){}
          }
          attached=root.BCCampaignFriendlyBridge.attachParent(channel.port1,session,draftKey,postContext);
          frame.contentWindow.postMessage({type:'bc-friendly-init',copy,code,online:true,official:session.official===true,draft,post},'*',[channel.port2]);
        }else if(scheduled){
          const channel=new MessageChannel(),port=channel.port1;
          let ready=false,seq=0,request=0,pending=new Map();
          port.onmessage=e=>{
            const m=e.data;if(m?.type==='ready'){ready=true;return;}
            if(m?.type==='fatal'&&!ready){failed=true;return;}
            if(m?.type==='checkpoint'&&Number.isSafeInteger(m.seq)&&m.seq>seq){
              seq=m.seq;let ok=false;try{scheduled.write(m.db,m.progress);ok=true;}catch(_){}
              port.postMessage({type:'ack',seq,ok});
            }
            if(m?.type==='flushed'&&pending.has(m.request)){pending.get(m.request)(m.ok===true);pending.delete(m.request);}
          };
          attached={dispose:()=>{port.close();for(const f of pending.values())f(false);pending.clear();},flush:()=>new Promise(resolve=>{
            if(!ready){resolve(false);return;}const id=++request;
            const timer=setTimeout(()=>{pending.delete(id);resolve(false);},5000);
            pending.set(id,ok=>{clearTimeout(timer);resolve(ok);});port.postMessage({type:'flush',request:id});
          })};
          frame.contentWindow.postMessage({type:'bc-friendly-init',copy,code,scheduled:{id:scheduled.id,checkpoint:scheduled.checkpoint,opponent:scheduled.opponent,scenarioIndex:scheduled.scenarioIndex,scenarioName:scheduled.scenarioName,customScenarioPayload:scheduled.customScenarioPayload,customRole:scheduled.customRole}},'*',[channel.port2]);
        }else if(gear){
          const channel=new MessageChannel(),port=channel.port1;
          let busy=false,blocked=false,last=0,revision=copy.sourceRevision;
          port.onmessage=async e=>{
            const m=e.data;if(disposed||blocked||busy||m?.type!=='gear-edit'||!Number.isSafeInteger(m.id)||m.id<=last||m.revision!==revision)return;
            last=m.id;busy=true;
            try{
              const result=await gear.commit(revision,m.operation);
              if(!result||result.copy?.sourceRevision!==revision+1)throw Error('Salvataggio non verificato. Riapri le schede.');
              revision=result.copy.sourceRevision;
              if(!disposed)port.postMessage({type:'gear-result',id:m.id,result});
            }catch(e){
              blocked=true;
              if(!disposed)port.postMessage({type:'gear-error',id:m.id,message:e?.message||'Salvataggio non verificato. Riapri le schede.'});
            }finally{busy=false;}
          };
          attached={dispose:()=>{port.onmessage=null;port.close();},flush:()=>Promise.resolve(!busy)};
          frame.contentWindow.postMessage({type:'bc-friendly-init',copy,code,inspection:true,gear:true},'*',[channel.port2]);
        }else frame.contentWindow.postMessage({type:'bc-friendly-init',copy,code,...(inspection?{inspection:true}:{})},'*');
      }catch(e){dispose().catch(()=>{});throw e;}
    };
    root.addEventListener('message',ready);
    timer=setTimeout(()=>{if(scheduled)failed=true;dispose().catch(()=>{});},15000);
    frame.srcdoc=html;frame.hidden=false;
    return Object.freeze({dispose,failed:()=>failed,flush:()=>attached?.flush()??Promise.resolve(!scheduled)});
  }
  root.BCCampaignFriendlyMount=Object.freeze({readResource,mount,mountOffline:(frame,copy)=>mount(frame,copy),mountInspection:(frame,copy)=>mount(frame,copy,null,null,null,null,true),mountEquipment:(frame,copy,context)=>mount(frame,copy,null,null,null,null,true,context),mountScheduled:(frame,copy,context)=>mount(frame,copy,null,null,null,context)});
})(window);
