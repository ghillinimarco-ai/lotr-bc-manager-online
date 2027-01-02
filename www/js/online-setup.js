(function(root){
    'use strict';
    const ID=/^[a-f0-9]{32}$/;
    const kinds=['none','infl','rr','xp','tk','amb','wd'];
    const kits=["Healer's Kit","Explorer's Kit","Scholar's Kit","Hunter's Kit","Raider's Kit"];
    const wanderers=['Wandering Swordsman','Wandering Marksman','Wandering Scavenger','Wandering Sage'];
    const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
    const costs=Object.freeze({infl:15,rr:15,xp:30,tk:30,amb:30,wd:70});
    const repeatable=k=>['infl','rr','xp'].includes(k);
    function plan(diff,hasWanderer,counts,assignedScenario=false){
        if(!integer(diff,0,1000000)||!counts||typeof counts!=='object'||Array.isArray(counts))return null;
        let cost=0;
        for(const [k,n] of Object.entries(counts)){
            if(!Object.hasOwn(costs,k)||!integer(n,0,repeatable(k)?66666:1)||(n&&(k==='wd'&&hasWanderer||k==='amb'&&assignedScenario)))return null;
            cost+=n*costs[k];if(cost>diff)return null;
        }
        let target=15*Math.floor(diff/15);
        if(!hasWanderer&&diff>=70)target=Math.max(target,70+15*Math.floor((diff-70)/15));
        return Object.freeze({cost,remaining:diff-cost,target,complete:cost===target});
    }
    function counts(a){
        if(a?.kind==='multi')return {infl:a.i,rr:a.r,xp:a.x,tk:a.k,amb:a.a,wd:a.w};
        return Object.fromEntries(Object.keys(costs).map(k=>[k,a?.kind===k?1:0]));
    }
    // The bridge keeps its established three arguments and bounded primitive payload.
    // Wire tuple: [budget, influence, reroll, XP, kit index, ambush, wanderer index].
    function encode(diff,c,kit='',wanderer=''){
        if(!plan(diff,false,c)||!!c.tk!==kits.includes(kit)||!!c.wd!==wanderers.includes(wanderer)||(!c.tk&&kit)||(!c.wd&&wanderer))throw Error('Vantaggi non validi.');
        return JSON.stringify([diff,c.infl||0,c.rr||0,c.xp||0,c.tk?kits.indexOf(kit)+1:0,c.amb||0,c.wd?wanderers.indexOf(wanderer)+1:0]);
    }
    function advantage(id,kind,detail=''){
        if(!ID.test(id))throw Error('Vantaggio non valido.');
        if(kind==='multi'){
            let tuple;try{tuple=JSON.parse(detail)}catch(_){throw Error('Vantaggi non validi.')}
            if(!Array.isArray(tuple)||tuple.length!==7)throw Error('Vantaggi non validi.');
            const [b,i,r,x,kit,a,hire]=tuple;
            if(!integer(b,15,1000000)||!integer(kit,0,kits.length)||!integer(hire,0,wanderers.length))throw Error('Vantaggi non validi.');
            const k=kit?1:0,w=hire?1:0,p=plan(b,false,{infl:i,rr:r,xp:x,tk:k,amb:a,wd:w});
            // Eligibility changes the optimum, so exact maximum is checked with frozen summaries.
            if(!p)throw Error('Vantaggi non validi.');
            return {id,kind,detail:'',b,c:p.cost,i,r,x,k,a,w,kit,hire};
        }
        if(!kinds.includes(kind)||(kind==='tk'?!kits.includes(detail):kind==='wd'?!wanderers.includes(detail):detail!==''))throw Error('Vantaggio non valido.');
        return {id,kind,detail};
    }
    function validateChoice(a,version,host,guest,role,assigned=false){
        if(!host||!guest||![1,2].includes(version)||!a)return false;
        const diff=Math.abs(host.rating-guest.rating),low=diff<15?'host':host.rating<guest.rating?'host':'guest',own=low==='host'?host:guest;
        if(low!==role||!integer(diff,0,1000000))return false;
        if(a.kind==='none')return diff<15;
        if(version===2){
            if(a.kind!=='multi'||a.b!==diff||diff<15)return false;
            const p=plan(diff,own.hasWanderer,counts(a),assigned);
            return !!p?.complete&&p.cost===a.c;
        }
        return a.kind!=='multi'&&Object.hasOwn(costs,a.kind)&&diff>=costs[a.kind]&&!(a.kind==='wd'&&own.hasWanderer);
    }
    function parseChoice(raw,id,version){
        if(raw.id!==id)return null;
        let a;
        if(raw.kind==='multi'){
            if(version!==2)return null;
            a=advantage(id,'multi',JSON.stringify([raw.b,raw.i,raw.r,raw.x,raw.kit,raw.a,raw.hire]));
            if(Object.keys(a).length!==Object.keys(raw).length||Object.keys(a).some(k=>a[k]!==raw[k]))return null;
        }else{
            if(version===2&&raw.kind!=='none')return null;
            a=advantage(id,raw.kind,raw.detail);
            if(Object.keys(raw).length!==3)return null;
        }
        return a;
    }
    function indexFromDice(table,roll){
        if(!integer(table,1,6)||!integer(roll,1,6))throw Error('D6 non valido.');
        return Math.floor((table-1)/2)*6+roll;
    }
    function scenario(id,mode,index=0,table=0,roll=0){
        if(!ID.test(id)||!(mode==='none'&&index===0&&table===0&&roll===0||mode==='manual'&&integer(index,1,18)&&table===0&&roll===0||mode==='dice'&&index===indexFromDice(table,roll)))throw Error('Scenario non valido.');
        return {id,mode,index,table,roll};
    }
    function readSetup(raw,hostUid,guestUid){
        if(!raw||![1,2].includes(raw.version)||!ID.test(raw.id))return null;
        const id=raw.id;let a=null,s=null;
        try{
            if(raw.advantage&&raw.advantage.id===id)a=parseChoice(raw.advantage,id,raw.version);
            if(a&&raw.scenario&&raw.scenario.id===id)s=scenario(id,raw.scenario.mode,raw.scenario.index,raw.scenario.table,raw.scenario.roll);
        }catch(_){}
        const hostReady=!!s&&raw.ready?.[hostUid]===id,guestReady=!!s&&raw.ready?.[guestUid]===id;
        return {id,version:raw.version,advantage:a,scenario:s,hostReady,guestReady,locked:hostReady&&guestReady};
    }
    function choiceRoles(comparison,choice){
        if(!comparison)return null;
        return {advantage:comparison.beneficiary||'host',scenario:counts(choice).amb===1?comparison.beneficiary:'host'};
    }
    // Rejection sampling avoids bias when turning random bytes into a D6.
    function d6(random){
        let n;do{n=random(new Uint8Array(1))[0]}while(n>=252);
        return n%6+1;
    }
    const api=Object.freeze({advantage,scenario,readSetup,choiceRoles,plan,counts,encode,validateChoice,repeatable,indexFromDice,d6,kits:Object.freeze(kits),wanderers:Object.freeze(wanderers)});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BCOnlineSetup=api;
})(typeof window==='undefined'?globalThis:window);
