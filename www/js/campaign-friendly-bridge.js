/* Isolated friendly room bridge: no authentication tokens, URLs, storage or raw
 * database operations cross the boundary. Only established session methods. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.BCCampaignFriendlyBridge=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const arity=Object.freeze({startSetup:0,selectAdvantage:3,selectScenario:5,confirmSetup:1,resetSetup:1,startMatch:3,
    clockAction:1,scoreAction:1,scoreCriterion:2,rollDice:1,confirmFinish:0,cancelFinish:0,verifiedResult:0,markApplied:0,close:0,reconnect:0,leave:0,commitPost:2});
  const validArgs=(method,args)=>Object.hasOwn(arity,method)&&Array.isArray(args)&&(args.length===arity[method]||method==='selectScenario'&&args.length===3)&&args.every(x=>typeof x==='string'&&x.length<=120||typeof x==='number'&&Number.isSafeInteger(x));
  function validatePost(value,state,context){
    const m=state?.match;
    if(!context||!m?.finish?.host||!m.finish.guest||!['host','guest'].includes(state.role)||!value||value.id!==m.id||value.revision!==context.revision||typeof value.text!=='string'||value.text.length>450000)throw Error('Bozza dopobattaglia non valida.');
    const d=JSON.parse(value.text),score=state.role==='host'?[m.hostScore.points,m.guestScore.points]:[m.guestScore.points,m.hostScore.points];
    const row=d?.campaignHistory?.[0];
    if(d?.bc!==context.faction||!Array.isArray(d.h)||!Array.isArray(d.t)||d.h.length+d.t.length>200||[...d.h,...d.t].some(u=>!u||typeof u.model!=='string'||typeof u.name!=='string'||!u.g)||d.adv||d.tm?.run||d.tm?.acc||d.campaignHistory.length!==1||row?.id!=='online-'+m.id||!Array.isArray(row.score)||row.score.length!==2||row.score.some((n,i)=>n!==score[i]))throw Error('Bozza dopobattaglia non valida.');
    return value;
  }
  function readPost(session,key,context){
    const raw=localStorage.getItem(key+'/post');
    return raw===null?null:validatePost(JSON.parse(raw),session.snapshot(),context);
  }
  function attachParent(port,session,draftKey=null,postContext=null){
    if(session?.temporary!==true)throw Error('Stanza non amichevole.');
    let live=true,last=0,draftFailed=false,committing=false,committed=false;
    const official=session.official===true;
    if(official&&typeof draftKey!=='string')throw Error('Registro ufficiale non disponibile.');
    const send=(message)=>{if(live)port.postMessage(message);};
    let postExpected=official&&postContext?readPost(session,draftKey,postContext):null;
    let flushResolve=null;
    const flush=()=>new Promise(resolve=>{
      if(!official||!postContext||!live||committed){resolve(true);return;}
      if(committing){resolve(false);return;}
      const timer=setTimeout(()=>{flushResolve=null;resolve(false);},2500);
      flushResolve=ok=>{clearTimeout(timer);flushResolve=null;resolve(ok);};
      send({type:'post-flush'});
    });
    const stop=async()=>{if(!live)return;live=false;port.onmessage=null;port.close();await session.leave();};
    port.onmessage=async e=>{
      const msg=e.data;
      if(live&&official&&postContext&&msg?.type==='post-flushed'){flushResolve?.(msg.ok===true);return;}
      if(live&&official&&postContext&&msg?.type==='post'){
        try{
          if(committing||committed||!Number.isSafeInteger(msg.seq)||msg.seq<1||session.snapshot()?.identityLost)throw Error('Sessione non disponibile.');
          const value=validatePost({id:msg.id,revision:postContext.revision,text:msg.text},session.snapshot(),postContext);
          const current=readPost(session,draftKey,postContext);
          if(JSON.stringify(current)!==JSON.stringify(postExpected)&&current?.text!==value.text)throw Error('Bozza modificata in un altro pannello.');
          const serialized=JSON.stringify(value);
          localStorage.setItem(draftKey+'/post',serialized);
          if(localStorage.getItem(draftKey+'/post')!==serialized)throw Error('Bozza non salvata.');
          postExpected=value;
          send({type:'post-ack',seq:msg.seq,ok:true});
        }catch(_){send({type:'post-ack',seq:msg.seq,ok:false});}
        return;
      }
      if(live&&official&&msg?.type==='draft'){
        try{
          const id=session.snapshot()?.match?.id;
          if(!/^[a-f0-9]{32}$/.test(id)||msg.id!==id||typeof msg.text!=='string'||msg.text.length>250000)throw Error('Bozza non valida.');
          const value=JSON.parse(msg.text);if(value?.v!==1||!Array.isArray(value.h)||!Array.isArray(value.t)||value.h.length+value.t.length>200)throw Error('Bozza non valida.');
          localStorage.setItem(draftKey,JSON.stringify({id,text:msg.text}));draftFailed=false;
        }catch(_){draftFailed=true;send({type:'draft-error'});}
        return;
      }
      if(!live||msg?.type!=='call'||!Number.isSafeInteger(msg.id)||msg.id<=last||!validArgs(msg.method,msg.args))return;
      last=msg.id;
      try{
        if(msg.method==='commitPost'){
          const [rating,wanderer]=msg.args;
          if(!official||!postContext?.commit||committing||committed||!postExpected||!Number.isSafeInteger(rating)||rating<0||rating>1000000||![0,1].includes(wanderer)||session.snapshot()?.identityLost)throw Error('Registrazione non disponibile.');
          const current=readPost(session,draftKey,postContext);
          if(JSON.stringify(current)!==JSON.stringify(postExpected))throw Error('Bozza modificata in un altro pannello.');
          committing=true;
          try{
            const receipt=await postContext.commit(current,rating,!!wanderer);
            if(receipt?.matchId!==current.id||receipt.revision!==current.revision+1)throw Error('Ricevuta non confermata.');
            committed=true;
            // Do not remove a changed checkpoint written by a different panel.
            try{if(JSON.stringify(readPost(session,draftKey,postContext))===JSON.stringify(current)){localStorage.removeItem(draftKey+'/post');localStorage.removeItem(draftKey);}}catch(_){}
            send({type:'result',id:msg.id,value:receipt});
            Promise.resolve().then(()=>postContext.onCommitted?.(receipt)).catch(()=>{});
          }finally{committing=false;}
          return;
        }
        if(official&&['markApplied','close'].includes(msg.method))throw Error('Operazione ufficiale non disponibile.');
        if(official&&msg.method==='verifiedResult'){
          const state=session.snapshot(),stored=JSON.parse(localStorage.getItem(draftKey)||'null');
          if(!postContext||!state?.match?.finish?.host||!state.match.finish.guest||stored?.id!==state.match.id||draftFailed||postExpected)throw Error('Dopobattaglia non disponibile.');
        }
        if(official&&msg.method==='confirmFinish'){
          const stored=JSON.parse(localStorage.getItem(draftKey)||'null');
          if(draftFailed||stored?.id!==session.snapshot()?.match?.id)throw Error('Bozza locale non salvata.');
        }
        const result=await session[msg.method](...msg.args);
        if(msg.method==='verifiedResult'&&(result?.temporary!==true||!/^friendly-[a-f0-9]{32}$/.test(result.id)))throw Error('Risultato non amichevole.');
        send({type:'result',id:msg.id,value:msg.method==='verifiedResult'||msg.method==='rollDice'?result:undefined});
        if(msg.method==='leave')await stop();
      }catch(_){send({type:'error',id:msg.id});}
    };
    port.start?.();
    send({type:'state',state:session.snapshot()});
    try{session.subscribe(state=>send({type:'state',state}),()=>send({type:'connection-error'}));}
    catch(e){stop().catch(()=>{});throw e;}
    return Object.freeze({dispose:stop,flush});
  }
  function attachChild(port,official=false,onPost=()=>{},onFlush=()=>true){
    let state=null,notify=()=>{},fail=()=>{},counter=0,live=true;
    const pending=new Map();
    const session={temporary:true,official,code:'friendly',snapshot:()=>state,subscribe(fn,err){notify=fn;fail=err;if(state)notify(state);}};
    const dispose=()=>{if(!live)return;live=false;port.onmessage=null;port.close();for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Stanza chiusa.'));}pending.clear();};
    for(const method of Object.keys(arity))session[method]=(...args)=>{
      if(!live||!validArgs(method,args))return Promise.reject(Error('Operazione non disponibile.'));
      const id=++counter;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{pending.delete(id);reject(Error('Operazione ancora in verifica.'));},20000);
        pending.set(id,{resolve,reject,timer});port.postMessage({type:'call',id,method,args});
      }).finally(()=>{if(method==='leave')dispose();});
    };
    port.onmessage=e=>{
      if(!live)return;const m=e.data;
      if(m?.type==='post-ack'){onPost(m);return;}
      if(m?.type==='post-flush'){Promise.resolve(onFlush()).then(ok=>{if(live)port.postMessage({type:'post-flushed',ok:ok===true});}).catch(()=>{if(live)port.postMessage({type:'post-flushed',ok:false});});return;}
      if(m?.type==='state'){state=m.state;notify(state);return;}
      if(m?.type==='draft-error'){fail(Error('Bozza locale non salvata.'));return;}
      if(m?.type==='connection-error'){fail(Error('Connessione non disponibile.'));return;}
      const p=pending.get(m?.id);if(!p||!['result','error'].includes(m.type))return;
      pending.delete(m.id);clearTimeout(p.timer);
      if(m.type==='error')p.reject(Error('Operazione non confermata.'));else p.resolve(m.value);
    };
    port.start?.();
    return {session:Object.freeze(session),dispose,savePost:(id,text,seq)=>{if(!live||!official)throw Error('Bozza non disponibile.');port.postMessage({type:'post',id,text,seq});},saveDraft:(id,text)=>{if(!live||!official)throw Error('Bozza non disponibile.');port.postMessage({type:'draft',id,text});}};
  }
  return Object.freeze({arity,validArgs,validatePost,readPost,attachParent,attachChild});
});
