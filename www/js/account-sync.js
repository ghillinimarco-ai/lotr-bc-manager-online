(function(root){
    'use strict';
    // Store only the opted-in device's baseline, never a second copy of army data.
    const KEY='bc-account-sync-v1:', ACTIVE=KEY+'active';
    const validUid=uid=>typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid);
    const validHash=hash=>typeof hash==='string'&&/^[0-9a-f]{64}$/.test(hash);
    const sameIds=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((id,i)=>id===b[i]);
    function validate(value){
        if(!value||value.version!==1||!Number.isSafeInteger(value.revision)||value.revision<1||!validHash(value.hash)||
           !Array.isArray(value.ids)||!value.ids.length||value.ids.length>30||new Set(value.ids).size!==value.ids.length||
           value.ids.some(id=>typeof id!=='string'||!id||id.length>128)||!['active','conflict','selection'].includes(value.state))throw Error('Stato sincronizzazione non valido');
        return value;
    }
    function createStore(storage){
        function key(uid){if(!validUid(uid))throw Error('Account non valido');return KEY+'uid:'+uid;}
        function activeUid(){const uid=storage.getItem(ACTIVE);return validUid(uid)?uid:null;}
        function read(uid){const raw=storage.getItem(key(uid));return raw===null?null:validate(JSON.parse(raw));}
        function write(uid,state){const raw=JSON.stringify(validate(state));storage.setItem(key(uid),raw);if(storage.getItem(key(uid))!==raw)throw Error('Stato non salvato');return state;}
        function enable(uid,state){write(uid,state);storage.setItem(ACTIVE,uid);if(activeUid()!==uid)throw Error('Sincronizzazione non attivata');}
        function disable(uid){if(activeUid()===uid){storage.removeItem(ACTIVE);if(activeUid()===uid)throw Error('Sincronizzazione non disattivata');}storage.removeItem(key(uid));}
        return Object.freeze({activeUid,read,write,enable,disable});
    }
    async function hash(payload){
        if(typeof payload!=='string'||!root.crypto?.subtle)throw Error('Impronta sicura non disponibile');
        return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))),x=>x.toString(16).padStart(2,'0')).join('');
    }
    async function baseline(ids,remote,localPayload){
        if(!localPayload||remote.payload!==localPayload||remote.revision<1)throw Error('Prima salva un backup identico alle armate selezionate.');
        return validate({version:1,revision:remote.revision,hash:await hash(localPayload),ids:[...ids],state:'active'});
    }
    async function plan(state,ids,payload,remote){
        validate(state);
        if(state.state!=='active')return {kind:state.state};
        if(remote.closed)return {kind:'conflict'};
        if(!sameIds(ids,state.ids))return {kind:'selection'};
        if(!payload)return {kind:'selection'};
        const localHash=await hash(payload),remoteHash=await hash(remote.payload||'');
        if(remote.payload===payload&&remote.revision>=state.revision&&remote.revision>0)return {kind:'current',hash:localHash,revision:remote.revision};
        if(remote.revision!==state.revision||remoteHash!==state.hash)return {kind:'conflict'};
        if(localHash===state.hash)return {kind:'current',hash:localHash,revision:state.revision};
        return {kind:'upload',hash:localHash,revision:state.revision};
    }
    // Read first, compare against the acknowledged baseline, then submit exactly once.
    // The existing RTDB revision rule rejects a race after the read.
    async function tick({uid,state,ids,payload,auth,stillCurrent}){
        if(!stillCurrent())return {kind:'deferred'};
        if(state.state!=='active')return {kind:state.state};
        if(!sameIds(ids,state.ids))return {kind:'selection'};
        const remote=await auth.backupRead(uid);
        if(!stillCurrent())return {kind:'deferred'};
        const decision=await plan(state,ids,payload,remote);
        if(!stillCurrent())return {kind:'deferred'};
        if(decision.kind!=='upload')return {...decision,remote};
        let result;
        try{result=await auth.backupWrite(uid,payload,decision.revision);}
        catch(error){return {kind:error?.code==='backup/denied'?'conflict':'uncertain',remote};}
        if(result.revision!==decision.revision+1||result.payload!==payload)return {kind:'uncertain',remote};
        return {kind:'synced',hash:decision.hash,revision:result.revision,remote:result};
    }
    function persistedPayload(ids,compact,prepare,storage=root.localStorage){
        const raw=storage.getItem(compact?'lotr_bc_online_v3':'lotr_bc_online_v2');
        if(!raw)throw Error('Archivio non ancora salvato');
        return prepare(JSON.parse(raw),ids);
    }
    const api=Object.freeze({createStore,deviceStore:()=>createStore(root.localStorage),persistedPayload,hash,baseline,plan,tick,sameIds});
    if(typeof module==='object'&&module.exports){module.exports=api;return;}
    root.BCAccountSync=api;
})(typeof window==='undefined'?globalThis:window);
