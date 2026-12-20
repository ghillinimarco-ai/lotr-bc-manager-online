(function(root){
    'use strict';
    const MAX=262144, LIMIT=30, FORMAT='bc-account-backup';
    const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
    const media=new Set(['img','logo','bg','image','photo','photos','images']);
    const unsafe=new Set(['__proto__','constructor','prototype']);
    const fail=(code='backup/invalid')=>{throw Object.assign(Error(code),{code});};
    function clean(x,depth=0,strict=false){
        if(depth>48)fail();
        if(x===null||typeof x==='boolean')return x;
        if(typeof x==='number'){if(!Number.isFinite(x))fail();return x;}
        if(typeof x==='string'){if(/(?:data:image\/|blob:|^img:)/i.test(x)){if(strict)fail();return '';}return x;}
        if(Array.isArray(x))return x.map(v=>clean(v,depth+1,strict));
        if(!record(x))fail();
        const out={};
        for(const [k,v] of Object.entries(x)){
            if(unsafe.has(k))fail();
            if(media.has(k.toLowerCase())){if(strict&&v!==''&&v!==null)fail();continue;}
            out[k]=clean(v,depth+1,strict);
        }
        return out;
    }
    function validArmy(a){
        return record(a)&&typeof a.name==='string'&&a.name.length>0&&a.name.length<=60&&record(a.data)&&
            typeof a.data.bc==='string'&&a.data.bc.length>0&&a.data.customCompanyDraft!==true&&!a.data.adv&&
            Array.isArray(a.data.h)&&Array.isArray(a.data.t)&&[...a.data.h,...a.data.t].every(u=>record(u)&&record(u.g)&&Object.values(u.g).every(Array.isArray));
    }
    function decode(payload){
        if(typeof payload!=='string'||!payload||payload.length>MAX||new TextEncoder().encode(payload).length>MAX)fail();
        let data;try{data=JSON.parse(payload);}catch(_){fail();}
        if(!record(data)||data.format!==FORMAT||data.version!==1||!Array.isArray(data.armies)||!data.armies.length||data.armies.length>LIMIT||!data.armies.every(validArmy))fail();
        return clean(data,0,true);
    }
    function prepare(archive,ids){
        if(!Array.isArray(ids)||!ids.length||ids.length>LIMIT||new Set(ids).size!==ids.length)fail('backup/selection');
        const armies=ids.map(id=>{
            const a=archive.list.find(x=>x.id===id);
            if(!a||!validArmy(a))fail('backup/selection');
            return {name:a.name,data:clean(a.data)};
        });
        const payload=JSON.stringify({format:FORMAT,version:1,armies});
        if(payload.length>MAX||new TextEncoder().encode(payload).length>MAX)fail('backup/size');
        decode(payload);return payload;
    }
    function parseRemote(value){
        if(record(value)&&value.closed===true&&Object.keys(value).length===1)return {closed:true,revision:0,updatedAt:0,payload:'',armies:[]};
        if(value===null)return {revision:0,updatedAt:0,payload:'',armies:[]};
        if(!record(value)||value.version!==1||!Number.isSafeInteger(value.revision)||value.revision<1||!Number.isSafeInteger(value.updatedAt)||value.updatedAt<=0||typeof value.payload!=='string')fail();
        const decoded=value.payload?decode(value.payload):{armies:[]};
        return {revision:value.revision,updatedAt:value.updatedAt,payload:value.payload,armies:decoded.armies};
    }
    function portable(payload){return JSON.stringify({app:'lotr-bc-roster',version:1,armies:decode(payload).armies});}
    const api=Object.freeze({MAX,LIMIT,prepare,decode,parseRemote,portable});
    if(typeof module==='object'&&module.exports){module.exports=api;return;}
    root.BCAccountBackup=api;
})(typeof window==='undefined'?globalThis:window);
