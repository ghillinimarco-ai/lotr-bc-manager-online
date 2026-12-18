(function(root){
    'use strict';
    function validConfig(config){
        if(!config || typeof config !== 'object')return false;
        if(!['apiKey','authDomain','projectId','appId','databaseURL'].every(key => typeof config[key] === 'string' && config[key].trim()))return false;
        try{
            const url=new URL(config.databaseURL);
            return url.protocol==='https:' && !url.username && !url.password && !url.search && !url.hash &&
                /\.(firebaseio\.com|firebasedatabase\.app)$/.test(url.hostname);
        }catch(e){return false;}
    }
    function createClient(config, loadSDK, isOnline, changed){
        let pending=null;
        const configured=validConfig(config);
        let status=configured?'idle':'unconfigured';
        const messages={
            idle:'Connessione non ancora verificata.',
            unconfigured:'Firebase non ancora configurato.',
            checking:'Verifica della connessione in corso…',
            offline:'Connessione Internet assente. La battaglia locale resta disponibile.',
            verified:'Connessione a Firebase e autenticazione verificate.',
            failed:'Verifica non riuscita. Controlla Internet e la configurazione Firebase, poi riprova.'
        };
        function snapshot(){return Object.freeze({configured,status,message:messages[status]});}
        function setStatus(next){status=next;if(changed)changed(snapshot());}
        function check(){
            if(pending)return pending;
            if(!configured){setStatus('unconfigured');return Promise.resolve(snapshot());}
            if(!isOnline()){setStatus('offline');return Promise.resolve(snapshot());}
            setStatus('checking');
            pending=Promise.resolve().then(loadSDK).then(sdk=>sdk.testConnection(config)).then(
                ()=>setStatus('verified'),
                ()=>setStatus('failed')
            ).then(()=>{pending=null;return snapshot();});
            return pending;
        }
        return Object.freeze({snapshot,check});
    }
    if(typeof module==='object'&&module.exports){
        module.exports={createClient,validConfig};
        return;
    }
    function paint(state){
        document.querySelectorAll('[data-bc-online-status]').forEach(node=>{node.textContent=state.message;});
        document.querySelectorAll('[data-bc-online-test],[data-bc-lobby=show]').forEach(node=>{node.disabled=!state.configured||state.status==='checking';});
    }
    const client=createClient(root.BCOnlineConfig,()=>import('./online-sdk.mjs'),()=>navigator.onLine!==false,paint);
    root.BCOnline=Object.freeze({
        snapshot:client.snapshot,check:client.check,
        card(){
            if(root.__tutOpen)return '';
            const state=client.snapshot();
            return '<section class="card"><h3>Modalità battaglia</h3><div class="bc-online-modes"><button type="button" class="btn on" disabled>Battaglia locale</button><button type="button" class="btn pri" data-bc-lobby="show"'+(!state.configured||state.status==='checking'?' disabled':'')+'>Battaglia online</button></div>'+
                '<p class="mut" role="status" data-bc-online-status>'+state.message+'</p>'+
                '<button type="button" class="btn" data-bc-online-test'+(!state.configured||state.status==='checking'?' disabled':'')+'>Verifica connessione</button></section>';
        }
    });
    document.addEventListener('click',event=>{
        const button=event.target.closest?.('[data-bc-online-test]');
        if(button){event.preventDefault();client.check();}
    });
})(typeof window==='undefined'?globalThis:window);
