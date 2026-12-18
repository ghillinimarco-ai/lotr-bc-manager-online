(function(root){
    'use strict';
    const ID=/^[a-f0-9]{32}$/;
    const kinds=['none','infl','rr','xp','tk','amb','wd'];
    const kits=["Healer's Kit","Explorer's Kit","Scholar's Kit","Hunter's Kit","Raider's Kit"];
    const wanderers=['Wandering Swordsman','Wandering Marksman','Wandering Scavenger','Wandering Sage'];
    const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
    function advantage(id,kind,detail=''){
        if(!ID.test(id)||!kinds.includes(kind)||(kind==='tk'?!kits.includes(detail):kind==='wd'?!wanderers.includes(detail):detail!==''))throw Error('Vantaggio non valido.');
        return {id,kind,detail};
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
        if(!raw||raw.version!==1||!ID.test(raw.id))return null;
        const id=raw.id;let a=null,s=null;
        try{
            if(raw.advantage&&raw.advantage.id===id)a=advantage(id,raw.advantage.kind,raw.advantage.detail);
            if(a&&raw.scenario&&raw.scenario.id===id)s=scenario(id,raw.scenario.mode,raw.scenario.index,raw.scenario.table,raw.scenario.roll);
        }catch(_){}
        const hostReady=!!s&&raw.ready?.[hostUid]===id,guestReady=!!s&&raw.ready?.[guestUid]===id;
        return {id,advantage:a,scenario:s,hostReady,guestReady,locked:hostReady&&guestReady};
    }
    function choiceRoles(comparison,choice){
        if(!comparison)return null;
        return {advantage:comparison.beneficiary||'host',scenario:choice?.kind==='amb'?comparison.beneficiary:'host'};
    }
    // Rejection sampling avoids bias when turning random bytes into a D6.
    function d6(random){
        let n;do{n=random(new Uint8Array(1))[0]}while(n>=252);
        return n%6+1;
    }
    const api=Object.freeze({advantage,scenario,readSetup,choiceRoles,indexFromDice,d6,kits:Object.freeze(kits),wanderers:Object.freeze(wanderers)});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BCOnlineSetup=api;
})(typeof window==='undefined'?globalThis:window);
