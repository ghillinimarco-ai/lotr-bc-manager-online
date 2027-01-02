(function(root){
    'use strict';
    const clone=x=>JSON.parse(JSON.stringify(x));
    const validUnit=u=>!!u&&(u.model||u.name)&&!u.miss;
    const compactUnit=u=>({bt:Array.isArray(u.bt)?u.bt.slice(0,4):[],bx:Array.isArray(u.bx)?u.bx.slice(0,5).map(Boolean):[],kl:Math.max(0,Number(u.kl)||0)});
    function signature(base){
        return JSON.stringify([base.bc,base.h,base.t,base.wand||'',base.ex?.w||null],(key,v)=>['img','bg','bt','bx','kl','tk'].includes(key)?undefined:v);
    }
    function initial(armyId,base){
        return {v:1,armyId,signature:signature(base),h:base.h.map(()=>compactUnit({})),t:base.t.map(()=>compactUnit({})),ex:{},rr:[false,false],rrUsed:0,kits:[],compact:!!base.bvc,expanded:[],open:{}};
    }
    function compatible(d,armyId,base){return d?.v===1&&d.armyId===armyId&&d.signature===signature(base)&&d.h?.length===base.h.length&&d.t?.length===base.t.length;}
    function projection(base,d,adv){
        const copy=clone(base);
        for(const k of ['h','t'])copy[k].forEach((u,i)=>{
            Object.assign(u,compactUnit(d[k][i]||{}));
            if(k==='h'&&!u.id)u.id='online-h-'+i;
            u.g=u.g||{};u.g.tk=[];
        });
        copy.ex=copy.ex||{};
        Object.values(copy.ex).forEach(x=>{delete x.bt;});
        for(const [k,v] of Object.entries(d.ex||{}))if(Array.isArray(v)){copy.ex[k]=copy.ex[k]||{};copy.ex[k].bt=v.slice(0,4);}
        for(const entry of d.kits||[]){
            const u=copy[entry.kind]?.[entry.index];
            if(validUnit(u))u.g.tk.push(entry.item);
        }
        copy.adv={...adv,rr:[...d.rr],rewardFacts:{...d.rewardFacts}};
        if(adv.kind==='multi'){
            const n=d.rrUsed??0,total=2*(adv.counts?.rr||0);
            if(!Number.isSafeInteger(n)||n<0||n>total)throw Error('Registro reroll non valido.');
            copy.adv.rrUsed=n;
        }
        copy.bvc=d.compact;
        return copy;
    }
    function collect(project,d){
        for(const k of ['h','t'])d[k]=project[k].map(compactUnit);
        d.ex={};
        for(const [k,x] of Object.entries(project.ex||{}))if(Array.isArray(x.bt))d.ex[k]=x.bt.slice(0,4);
        return d;
    }
    // A single eligible hero or troop, as required by the offline end-battle check.
    function useReroll(d,adv){
        const n=d.rrUsed??0,total=2*(adv.counts?.rr||0);
        if(adv.kind!=='multi'||!adv.mineLow||!Number.isSafeInteger(n)||n<0||n>=total)return false;
        d.rrUsed=n+1;return true;
    }
    function selectedMvp(d,base){
        if(!d||!base)return null;
        const chosen=['h','t'].flatMap(k=>(d[k]||[]).flatMap((u,i)=>u?.bx?.[3]?[base[k]?.[i]]:[]));
        return chosen.length===1&&validUnit(chosen[0])?chosen[0]:null;
    }
    function mvp(d,base,k,i,checked){
        if(!['h','t'].includes(k)||!validUnit(base[k][i]))return false;
        if(checked)for(const kind of ['h','t'])for(const u of d[kind])if(u.bx)u.bx[3]=false;
        d[k][i].bx[3]=!!checked;return true;
    }
    function kitAllowed(item,kind,evil){return (!/Hero Only/.test(item)||kind==='h')&&(!/Evil Only/.test(item)||evil);}
    function assignKit(d,base,definition,item,kind,index,evil){
        const max=definition.find(x=>x[0]===item)?.[1]||0;
        if(!['h','t'].includes(kind)||!validUnit(base[kind][index])||!kitAllowed(item,kind,evil)||d.kits.filter(x=>x.item===item).length>=max)return false;
        d.kits.push({kind,index,item});return true;
    }
    function forCommit(base,d,adv,result){
        if(!result||!/^online-[a-f0-9]{32}$/.test(result.id)||!Array.isArray(result.score)||result.score.length!==2||!result.score.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999)||!Number.isSafeInteger(result.duration)||result.duration<0)throw Error('Risultato non valido.');
        if(base.adv||base.tm?.run||base.tm?.acc)throw Error('Battaglia locale in corso.');
        if(base.campaignHistory?.some(x=>x.id===result.id))throw Error('Battaglia già registrata.');
        const p=projection(base,d,adv);
        // Temporary display IDs must not leak into the permanent company.
        p.h.forEach((u,i)=>{if(!base.h[i].id)delete u.id;});
        p.sc=[...result.score];p.tm={mode:'up',dur:0,run:false,t0:0,acc:result.duration,fired:false};
        p.adv.historyId=result.id;
        p.adv.blessingActive=base.scenarioRewards?.bc===base.bc?base.scenarioRewards.blessing||'':'';
        return p;
    }
    const api=Object.freeze({forCommit,signature,initial,compatible,projection,collect,mvp,useReroll,selectedMvp,kitAllowed,assignKit,validUnit});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BCOnlineUnits=api;
})(typeof window==='undefined'?globalThis:window);
