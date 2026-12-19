const K='lotr_bc_online_v1',TAB0='sum';let tab=TAB0;
const HS={bw:['Wargear base',5],aw:['Wargear aggiuntivo',5],eq:['Equipaggiamento / Creature',6],mn:['Regole minori',4],sp:['Regole speciali',5],cu:['Upgrade di compagnia',1],spl:['Incantesimi (Channeling)',6],ha:['Azioni eroiche',5],inj:['Infortuni',2],tk:['Kit (temporaneo)',12]};
const TS={bw:['Wargear base',6],aw:['Wargear aggiuntivo',6],eq:['Equipaggiamento',6],inj:['Infortuni',2],tk:['Kit (temporaneo)',12]};
const mk=(S)=>{const g={};for(const k in S)g[k]=Array(S[k][1]).fill('');return g};
const newH=()=>({name:'',model:'',rank:'',path:'',mod:Array(9).fill(0),mfw:[0,0,0],g:mk(HS),xp:'',miss:false,img:''});
const newT=()=>({name:'',model:'',rank:'',mod:Array(9).fill(0),g:mk(TS),xp:'',miss:false,img:''});
const fresh=()=>({bc:'',infl:0,wand:'',notes:'',h:Array.from({length:3},newH),t:Array.from({length:5},newT)});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* SAFE DATABASE INITIALIZATION */

let DB;

function validateStoredArmy(d){

    const isRecord=x=>
        x!==null&&
        typeof x==='object'&&
        !Array.isArray(x);

    const validUnit=x=>
        isRecord(x)&&
        isRecord(x.g)&&
        Object.values(x.g).every(
            values=>Array.isArray(values)
        );

    return isRecord(d)&&
        Array.isArray(d.h)&&
        Array.isArray(d.t)&&
        d.h.every(validUnit)&&
        d.t.every(validUnit);
}

function validateStoredDB(db){

    if(!db||
       !Array.isArray(db.list)||
       !db.list.length){

        throw new Error(
            'Struttura database non valida'
        );
    }

    const ids=new Set();

    for(const a of db.list){

        if(!a||
           typeof a.id!=='string'||
           !a.id||
           typeof a.name!=='string'||
           ids.has(a.id)||
           !validateStoredArmy(a.data)){

            throw new Error(
                'Archivio armate non valido'
            );
        }

        ids.add(a.id);
    }

    if(!ids.has(db.cur)){

        db.cur=db.list[0].id;
    }

    return db;
}

function readStoredJSON(key){

    const raw=localStorage.getItem(key);

    if(raw===null)return null;

    try{

        const parsed=JSON.parse(raw);

        if(parsed===null){

            throw new Error('Archivio nullo');
        }

        return parsed;

    }catch(err){

        throw new Error(
            'Archivio danneggiato: '+key
        );
    }
}

if(window.BCStorageRuntime&&
   BCStorageRuntime.active){

    DB=validateStoredDB(
        BCStorageRuntime.takeInitial()
    );

}else{

    const stored=readStoredJSON(
        'lotr_bc_online_v2'
    );

    if(stored!==null){

        DB=validateStoredDB(stored);

    }else{

        if(localStorage.getItem('lotr_bc_online_v3')!==null){

            throw new Error(
                'Archivio compatto presente ma non attivo. '+
                'Verificare i dati prima di continuare.'
            );
        }

        const legacy=readStoredJSON(K);

        if(legacy!==null&&
           !validateStoredArmy(legacy)){

            throw new Error(
                'Archivio precedente non valido'
            );
        }

        const id=uid();

        DB={

            cur:id,

            list:[{

                id:id,
                name:'Armata 1',
                data:legacy||fresh()

            }]
        };
    }
}
const army=()=>DB.list.find(a=>a.id===DB.cur)||DB.list[0];
const emp=x=>!x.name&&!x.model&&!x.img&&!x.xp&&Object.values(x.g).every(a=>a.every(v=>!v))&&(x.mfw||[]).every(v=>!v)&&(x.mod||[]).every(v=>!v);
DB.list.forEach(a=>{const d=a.data;while(d.h.length>3&&emp(d.h[d.h.length-1]))d.h.pop();while(d.t.length>5&&emp(d.t[d.t.length-1]))d.t.pop()});
const ALIAS=D.alias||{},hasK=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function raceTheme(d){const B=D.bcs.find(b=>b.id===d.bc),rm=(D.themes&&D.themes[d.bc]&&D.themes[d.bc].c1&&D.themes[d.bc])||(B&&D.racemeta&&D.racemeta[B.race]);
 if(!rm){if(d.cAuto){delete d.c1;delete d.c2;delete d.cAuto}return}
 if((!d.c1&&!d.c2)||d.cAuto){d.c1=rm.c1;d.c2=rm.c2;d.cAuto=true}}
let aliasN=0;DB.list.forEach(a=>{aliasN+=applyAlias(a.data);raceTheme(a.data)});
let S=army().data,pend='',mo=false,mc=false,mb=false;const OP={};
/* DATABASE SAVE OPTIMIZATION */

/* VERIFIED DATABASE SAVE */

/* Company identity protection: a pristine selection can be changed until the first edit. */
const companyInitializing=new WeakSet();
function companyFingerprint(a){
    const copy=JSON.parse(JSON.stringify(a));
    for(const k of ['companyBaseline','companyLocked','cAuto','c1','c2','tDirty'])delete copy[k];
    return JSON.stringify(copy);
}
function companyIsLocked(a){
    if(!a||!a.bc||companyInitializing.has(a))return false;
    if(a.companyLocked===true||typeof a.companyBaseline!=='string')return true;
    return a.companyBaseline!==companyFingerprint(a);
}
function protectCompany(a){
    if(companyIsLocked(a)){a.companyLocked=true;delete a.companyBaseline;}
    return !!a.companyLocked;
}
function finishCompanyInitialization(a){
    if(!companyInitializing.has(a))return false;
    a.companyLocked=false;a.companyBaseline=companyFingerprint(a);companyInitializing.delete(a);return true;
}
function companyBlockedNotice(){
    infoBox(["Impossibile sovrascrivere un'armata personalizzata.","Crea una nuova armata se vuoi esplorare altre compagnie!"]);
}

const save=()=>{
    // Battle completion commits only after all synchronous calculation stages succeed.
    if(window.BCBattleTransactionActive?.deferSave)return true;
    if(!companyInitializing.has(S))protectCompany(S);
    // Demo changes are memory-only, including render-triggered saves.
    if(window.BCTutorialSandbox?.active)return true;

    try{

        if(window.BCStorageRuntime&&
           BCStorageRuntime.active){

            BCStorageRuntime.persist(DB);

        }else{

            const serialized=JSON.stringify(DB);

            const stored=localStorage.getItem(
                'lotr_bc_online_v2'
            );

            if(serialized!==stored){

                localStorage.setItem(
                    'lotr_bc_online_v2',
                    serialized
                );
            }
        }

        save.w=0;
        save.lastError='';
        // Online shares only the selected company's confirmed summary, after local persistence.
        try{window.BCLobby?.syncCompany?.()}catch(_){}
        try{window.BCAccountSyncNotify?.()}catch(_){}

        return true;

    }catch(err){

        console.error('[DATABASE-SAVE]',err);

        const quotaError=

            err&&(
                err.name==='QuotaExceededError'||
                err.name==='NS_ERROR_DOM_QUOTA_REACHED'
            );

        save.lastError=quotaError?

            'Spazio di archiviazione insufficiente':

            'Impossibile salvare il database';

        if(!save.w){

            save.w=1;

            alert(

                save.lastError+'.\n\n'+

                'Le ultime modifiche potrebbero '+
                'non essere state salvate.\n\n'+

                'Esporta un backup JSON prima di '+
                'chiudere o ricaricare l’applicazione.'

            );
        }

        return false;
    }
};
function applyAlias(d){let n=0;const A=(c,v)=>{const m=ALIAS[c];if(v&&m&&hasK(m,v)&&m[v]&&m[v]!==v){n++;return m[v]}return v},L=(g,k,c)=>{if(Array.isArray(g[k]))g[k]=g[k].map(v=>A(c,v))};
 d.bc=A('bc',d.bc);d.wand=A('wanderers',d.wand);
 d.h.forEach(h=>{h.model=A('profiles',h.model);h.path=A('paths',h.path);const g=h.g;L(g,'bw','wargear');L(g,'aw','wargear');L(g,'eq','equip');L(g,'mn','minor');L(g,'sp','special');L(g,'cu','comp');L(g,'spl','spells');L(g,'ha','heroic');L(g,'inj','injuries')});
 d.t.forEach(t=>{t.model=A('profiles',t.model);const g=t.g;L(g,'bw','wargear');L(g,'aw','wargear');L(g,'eq','equip');L(g,'inj','injuries')});return n}
let DL=null;try{if(typeof window!=='undefined'&&window.claude&&window.claude.use)window.claude.use('downloads').then(d=>{DL=d}).catch(()=>{})}catch(e){}
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'armata';
/* ==========================================================
   SAFE IMAGE & THEME VALIDATION
   Phase 10 - Step 10.3C
   ========================================================== */

function isSafeImageData(value){

    if(typeof value!=='string')return false;

    const match=value.match(

        /^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/i

    );

    if(!match)return false;

    if(match[2].length%4!==0)return false;

    return true;
}

function safeThemeColor(value,fallback=''){

    return typeof value==='string'&&
        /^#[0-9a-f]{6}$/i.test(value)?

        value:fallback;
}

function safeThemeNumber(value,min,max,fallback){

    if(value===null||
       value===undefined||
       value==='')return fallback;

    if(typeof value!=='number'&&
       typeof value!=='string')return fallback;

    const number=Number(value);

    return Number.isFinite(number)?

        Math.min(max,Math.max(min,number)):

        fallback;
}

function validateArmyMedia(d){

    function check(owner,key){

        if(!owner)return;

        const value=owner[key];

        if(value===undefined||
           value===null||
           value==='')return;

        if(!isSafeImageData(value)){

            throw new Error(
                'Formato immagine non consentito: '+key
            );
        }
    }

    check(d,'logo');
    check(d,'bg');

    for(const h of d.h){

        check(h,'img');
    }

    for(const t of d.t){

        check(t,'img');
    }

    for(const x of Object.values(d.ex||{})){

        check(x,'img');
    }

    for(const key of ['c1','c2']){

        if(d[key]!=null&&
           d[key]!==''&&
           !safeThemeColor(d[key])){

            throw new Error(
                'Colore personalizzato non valido'
            );
        }
    }

    if(d.bgo!=null){

        d.bgo=safeThemeNumber(d.bgo,0,100,40);
    }

    if(d.bgb!=null){

        d.bgb=safeThemeNumber(d.bgb,0,12,0);
    }
}

/* ==========================================================
   PORTABLE JSON EXPORT
   Phase 9 - Step 10D
   ========================================================== */

function checkPortableImages(d){

    function check(owner,key){

        if(!owner)return;

        const value=owner[key];

        if(typeof value==='string'&&
           /^(img:|blob:)/i.test(value)){

            throw new Error(
                'Immagine non ancora ricostruita'
            );
        }
    }

    check(d,'logo');
    check(d,'bg');

    (d.h||[]).forEach(function(h){
        check(h,'img');
    });

    (d.t||[]).forEach(function(t){
        check(t,'img');
    });

    Object.values(d.ex||{}).forEach(function(x){
        check(x,'img');
    });
}

function buildPortableExport(all){

    const selected=all?DB.list:[army()];

    selected.forEach(function(a){

        checkPortableImages(a.data);
    });

    const obj={
        app:'lotr-bc-roster',
        version:1,
        dataVersion:D.ver.v,
        exportedAt:new Date().toISOString(),

        armies:selected.map(function(a){

            return {
                name:a.name,
                data:a.data
            };
        })
    };

    const fn=all?

        'lotr-armate-'+
        new Date().toISOString().slice(0,10)+
        '.json':

        'armata-'+slug(army().name)+'.json';

    return {
        filename:fn,
        text:JSON.stringify(obj,null,2)
    };
}

async function doExport(a){

    let backup;

    try{

        backup=buildPortableExport(a==='expall');

    }catch(err){

        console.error('[JSON-EXPORT]',err);

        toast(
            'Esportazione non riuscita: immagini non disponibili'
        );

        return;
    }

    const fn=backup.filename;
    const txt=backup.text;

    if(DL){

        try{

            await DL.save({
                filename:fn,
                data:txt
            });

            toast('Esportato: '+fn);

        }catch(e){

            if(!e||e.code!=='declined'){
                toast('Esportazione non riuscita');
            }
        }

        return;
    }

    try{

        const u=URL.createObjectURL(
            new Blob([txt],{
                type:'application/json'
            })
        );

        const l=document.createElement('a');

        l.href=u;
        l.download=fn;

        document.body.appendChild(l);

        l.click();
        l.remove();

        setTimeout(function(){
            URL.revokeObjectURL(u);
        },2000);

        toast('Esportato: '+fn);

    }catch(e){

        toast('Esportazione non disponibile');
    }
}

const normG=(g,SL)=>{const r={};for(const k in SL){const a=Array.isArray(g&&g[k])?g[k].slice():[];while(a.length<SL[k][1])a.push('');r[k]=a}return r};
function normA(d){const o=Object.assign(fresh(),d),ob=x=>x&&typeof x==='object';
 o.h=d.h.filter(ob).map(x=>{const n=Object.assign(newH(),x);n.g=normG(x.g,HS);if(!Array.isArray(n.mod)||n.mod.length!==9)n.mod=Array(9).fill(0);if(!Array.isArray(n.mfw)||n.mfw.length!==3)n.mfw=[0,0,0];return n});
 o.t=d.t.filter(ob).map(x=>{const n=Object.assign(newT(),x);n.g=normG(x.g,TS);return n});
 if(!o.h.length)o.h=fresh().h;if(!o.t.length)o.t=fresh().t;return o}
/* ==========================================================
   SAFE JSON IMPORT
   Phase 10 - Step 10.3A
   ========================================================== */

const BC_IMPORT_MAX_BYTES=64*1024*1024;

/* Step 18.3 — optional campaign data in portable backups. */
function validateCampaignData(d){
    const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
    const str=v=>typeof v==='string';
    const count=v=>Number.isSafeInteger(v)&&v>=0;
    const date=v=>str(v)&&Number.isFinite(Date.parse(v));
    const fail=field=>{throw new Error('Dati campagna non validi: '+field)};
    function rows(key,check){
        if(d[key]==null)return;
        if(!Array.isArray(d[key]))fail(key);
        const ids=new Set();
        for(const v of d[key]){
            if(!record(v)||!str(v.id)||!v.id||ids.has(v.id)||!date(v.date)||!check(v))fail(key);
            ids.add(v.id);
        }
    }
    function validCustom(b,points){
        if(b==null)return true;
        try{window.BCCustomScenarios.battleSnapshot(b.definition,b.role);if(points!=null)window.BCCustomScenarios.battleTotals(b,points);return true}catch(e){return false}
    }
    const person=u=>record(u)&&str(u.name)&&str(u.model);
    rows('campaignHistory',v=>validCustom(v.customScenario)&&str(v.scenario)&&count(v.duration)&&count(v.rating)&&
        (v.opponentRating==null||count(v.opponentRating))&&Array.isArray(v.score)&&v.score.length===2&&v.score.every(count)&&
        v.result===(v.score[0]>v.score[1]?'w':v.score[0]===v.score[1]?'d':'l')&&
        Number.isSafeInteger(v.influence)&&count(v.xp)&&Array.isArray(v.units)&&
        v.units.every(u=>person(u)&&['h','t'].includes(u.kind)&&count(u.xp)&&count(u.advances)&&typeof u.mvp==='boolean'&&typeof u.out==='boolean'));
    rows('campaignEvents',v=>['recruit','hero','promotion','death','retire'].includes(v.type)&&
        str(v.detail)&&count(v.rating)&&Array.isArray(v.units)&&v.units.every(person));
    const r=d.scenarioRewards;
    if(r!=null&&(!record(r)||!str(r.bc)||
        ['rendezvous','vantage'].some(k=>r[k]!=null&&typeof r[k]!=='boolean')||
        (r.blessing!=null&&!str(r.blessing))||(r.equipment!=null&&!count(r.equipment))))fail('scenarioRewards');
    const a=d.adv;
    if(a!=null){
        if(!record(a))fail('adv');
        if(a.scenario!=null&&!str(a.scenario))fail('adv.scenario');
        if(a.customScenario!=null&&(a.scenario!=='Scenario personalizzato'||!validCustom(a.customScenario,a.scenarioPoints)))fail('adv.customScenario');
        if(a.scenarioChosen!=null&&typeof a.scenarioChosen!=='boolean')fail('adv.scenarioChosen');
        if(a.scenarioBonus!=null&&(!record(a.scenarioBonus)||Object.values(a.scenarioBonus).some(v=>v!==1)))fail('adv.scenarioBonus');
        if(a.scenarioPoints!=null&&(!record(a.scenarioPoints)||Object.entries(a.scenarioPoints).some(([k,v])=>!/^\d+$/.test(k)||!Array.isArray(v)||v.length!==2||!v.every(count))))fail('adv.scenarioPoints');
        if(a.rewardFacts!=null&&(!record(a.rewardFacts)||['survived','cargo','markers'].some(k=>a.rewardFacts[k]!=null&&typeof a.rewardFacts[k]!=='boolean')||(a.rewardFacts.relic!=null&&(!str(a.rewardFacts.relic)||!/^([ht]\.\d+)?$/.test(a.rewardFacts.relic)))))fail('adv.rewardFacts');
    }
    return true;
}

function importText(txt){

    importText.lastError='';

    try{

        if(typeof txt!=='string'||!txt.trim()){

            throw new Error('File vuoto');
        }

        if(txt.length>BC_IMPORT_MAX_BYTES){

            throw new Error('File troppo grande');
        }

        let o;

        try{

            o=JSON.parse(txt);

        }catch(err){

            throw new Error('Formato JSON non valido');
        }

        const isRecord=value=>

            value!==null&&
            typeof value==='object'&&
            !Array.isArray(value);

        // Reject unsafe properties and excessive nesting.

        const forbidden=new Set([

            '__proto__',
            'prototype',
            'constructor'

        ]);

        function validateTree(value,depth){

            if(depth>64){

                throw new Error(
                    'Struttura JSON troppo complessa'
                );
            }

            if(value===null||
               typeof value!=='object'){

                if(typeof value==='number'&&
                   !Number.isFinite(value)){

                    throw new Error(
                        'Valore numerico non valido'
                    );
                }

                return;
            }

            for(const key of Object.keys(value)){

                if(forbidden.has(key)){

                    throw new Error(
                        'Proprietà JSON non consentita'
                    );
                }

                validateTree(value[key],depth+1);
            }
        }

        validateTree(o,0);

        // Validate backup metadata when present.

        if(isRecord(o)&&
           Object.prototype.hasOwnProperty.call(o,'app')&&
           o.app!=='lotr-bc-roster'){

            throw new Error(
                'Backup appartenente a un’altra applicazione'
            );
        }

        if(isRecord(o)&&
           Array.isArray(o.armies)&&
           Object.prototype.hasOwnProperty.call(o,'version')&&
           o.version!==1){

            throw new Error(
                'Versione backup non supportata'
            );
        }

        // Preserve compatibility with legacy formats.

        const list=Array.isArray(o)?

            o:

            isRecord(o)&&Array.isArray(o.armies)?

                o.armies:

                isRecord(o)&&
                Array.isArray(o.h)&&
                Array.isArray(o.t)?

                    [{name:o.name,data:o}]:

                    null;

        if(!list||!list.length){

            throw new Error(
                'Nessuna armata presente nel file'
            );
        }

        const staged=[];

        const names=new Set(
            DB.list.map(a=>a.name)
        );

        const ids=new Set(
            DB.list.map(a=>a.id)
        );

        for(let i=0;i<list.length;i++){

            const a=list[i];

            if(!isRecord(a)){

                throw new Error(
                    'Armata non valida: '+(i+1)
                );
            }

            const d=a.data||
                (
                    Array.isArray(a.h)&&
                    Array.isArray(a.t)?
                    a:null
                );

            if(!isRecord(d)||
               !Array.isArray(d.h)||
               !Array.isArray(d.t)){

                throw new Error(
                    'Struttura armata non valida: '+(i+1)
                );
            }

            for(const unit of [...d.h,...d.t]){

                if(!isRecord(unit)){

                    throw new Error(
                        'Profilo non valido nell’armata '+(i+1)
                    );
                }

                if(unit.g!=null&&!isRecord(unit.g)){

                    throw new Error(
                        'Equipaggiamento non valido'
                    );
                }

                for(const values of Object.values(unit.g||{})){

                    if(!Array.isArray(values)){

                        throw new Error(
                            'Gruppo equipaggiamento non valido'
                        );
                    }

                    if(values.some(v=>
                        v!==null&&typeof v==='object'
                    )){

                        throw new Error(
                            'Voce equipaggiamento non valida'
                        );
                    }
                }
            }

            if(d.ex!=null&&!isRecord(d.ex)){

                throw new Error(
                    'Dati aggiuntivi armata non validi'
                );
            }

            // Prepare without modifying the live database.

const nd=normA(d);

checkPortableImages(nd);

validateArmyMedia(nd);
validateCampaignData(nd);

            applyAlias(nd);
            raceTheme(nd);

            const base=String(

                typeof a.name==='string'&&a.name?

                    a.name:

                    'Armata importata'

            ).slice(0,60);

            let name=base;
            let k=0;

            while(names.has(name)){

                k++;

                name=base+' (importata'+
                    (k>1?' '+k:'')+')';
            }

            names.add(name);

            let id;

            do{

                id=uid();

            }while(ids.has(id));

            ids.add(id);

            staged.push({

                id:id,
                name:name,
                data:nd

            });
        }

        // Commit only after every army has passed validation.

        DB.list=DB.list.concat(staged);

        DB.cur=staged[staged.length-1].id;

        S=army().data;

        return staged.length;

    }catch(err){

        console.warn('[JSON-IMPORT]',err);

        importText.lastError=
            err.message||'Importazione non riuscita';

        return -1;
    }
}


// Cloud restores reuse the portable import validator and always append new copies.
function restoreCloudBackup(payload){
    if(window.__tutOpen||window.BCTutorialSandbox?.active||window.BCBattleTransactionActive?.deferSave||window.BCLobby?.isActive()||S.adv)throw Error('Archivio occupato');
    const oldList=DB.list,oldCur=DB.cur,oldS=S;
    const count=importText(window.BCAccountBackup.portable(payload));
    if(count<1)throw Error('Backup non valido');
    if(!save()){
        DB.list=oldList;DB.cur=oldCur;S=oldS;
        throw Error('Ripristino non salvato');
    }
    tab='sum';render();
    return count;
}
