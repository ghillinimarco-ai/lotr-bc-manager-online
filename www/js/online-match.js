(function(root){
    'use strict';
    const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
    const validID=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
    const MAX=86400000*7, CAP=1000000;
    // Numeric scoring options from the offline scenario guide (checked by regression tests).
    const scenarios=[[[0,1,3,5],[0,3,5],[0,2],[0,1,2],[0,3],[0,1,2,3]],[[0,4,8,12],[0,1,3,5],[0,1,3]],[[0,2,4,6],[0,2,4,6],[0,1,3,5],[0,1,3]],[[0,1,3,5],[0,1,3,5],[0,1,3,5],[0,1,2],[0,1,3]],[[0,4,8,12],[0,1,3],[0,1,3],[0,2]],[[0,1,3,5],[0,3,5],[0,2],[0,1,2],[0,3],[0,1,2,3]],[[0,4,8],[0,1,2,3,4,5],[0,1,3],[0,1,2],[0,1,2]],[[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2],[0,1,3]],[[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,3],[0,1,3],[0,1,2]],[[0,3,6,9],[0,1,2,3],[0,1],[0,1,3],[0,1,3],[0,2],[0,1,2]],[[0,2,4,6,8,10,12],[0,1,3],[0,1,3],[0,1,2]],[[0,2,4,6,8,10,12],[0,1,2,3,4,5,6],[0,1,3],[0,1,3],[0,1,2]],[[0,4,8,12],[0,1,3],[0,1,3],[0,2]],[[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,2]],[[0,4,8,12],[0,2,4,6],[0,1,3],[0,3,6]],[[0,4,8,12],[0,1,3],[0,1,3],[0,2]],[[0,4,8,12],[0,1,3],[0,1,3],[0,2]],[[0,1,2,3,4,5],[0,3,6,9,12,15],[0,1,2,3,4,5],[0,3,6,9,12,15],[0,1,2],[0,1,3]]];
    const ROWS=10;
    function options(index,row){return scenarios[index-1]?.[row]||[0];}
    function criteriaScore(criteria,index){
        if(!integer(index,1,18)||!criteria||Object.keys(criteria).length!==ROWS)return null;
        let total=0;
        for(let i=0;i<ROWS;i++){const value=criteria["r"+i];if(!options(index,i).includes(value))return null;total+=value;}
        return total;
    }
    function nextCriterion(s,index,row,value){
        if(!integer(index,1,18)||!integer(row,0,scenarios[index-1].length-1)||!options(index,row).includes(value))throw Error("Criterio non valido.");
        const criteria=s.criteria?{...s.criteria}:Object.fromEntries(Array.from({length:ROWS},(_,i)=>["r"+i,0]));
        criteria["r"+row]=value;
        return {rev:s.rev+1,points:criteriaScore(criteria,index),criteria};
    }
    function initial(id,mode,duration){
        if(!validID(id)||!(mode==='up'&&duration===0||mode==='down'&&integer(duration,60000,14400000)&&duration%60000===0))throw Error('Configurazione tempo non valida.');
        return {id,clock:{rev:0,turn:1,mode,duration,acc:0,start:0,stop:0},hostScore:{rev:0,points:0},guestScore:{rev:0,points:0}};
    }
    function customScore(s,definition,role,C){
        if(!s||!definition||!C||!['attacker','defender'].includes(role)||s.criteria!=null)return null;
        if(s.customValues==null)return s.rev===0&&s.points===0?Array(definition.criteria.length).fill(0):null;
        let values;try{values=JSON.parse(s.customValues);}catch(_){return null;}
        if(!Array.isArray(values)||values.length!==definition.criteria.length||JSON.stringify(values)!==s.customValues)return null;
        if(values.some((n,i)=>!C.scoreOptions(definition.criteria[i],role).some(v=>v.value===n))||values.reduce((a,b)=>a+b,0)!==s.points)return null;
        return values;
    }
    function nextCustomCriterion(s,definition,role,row,value,C){
        const values=customScore(s,definition,role,C);
        if(!values||!integer(row,0,values.length-1)||!C.scoreOptions(definition.criteria[row],role).some(v=>v.value===value))throw Error('Criterio personalizzato non valido.');
        values[row]=value;
        return {rev:s.rev+1,points:values.reduce((a,b)=>a+b,0),customValues:JSON.stringify(values)};
    }
    function read(raw,id,index=0,definition=null,C=null){
        if(!raw||raw.id!==id)return null;
        try{
            initial(id,raw.clock.mode,raw.clock.duration);
            const c=raw.clock;
            if(!integer(c.rev,0,CAP)||!integer(c.turn,1,999)||!integer(c.acc,0,MAX)||!integer(c.start,0,Number.MAX_SAFE_INTEGER)||!integer(c.stop,0,Number.MAX_SAFE_INTEGER)||(c.stop!==0&&(!c.start||c.stop<c.start)))return null;
            const score=(s,role)=>{
                if(!s||!integer(s.rev,0,CAP)||!integer(s.points,0,999))return null;
                if(definition){if(!customScore(s,definition,role,C))return null;return {...s};}
                if(s.customValues!=null)return null;
                if(s.criteria!=null){if(criteriaScore(s.criteria,index)!==s.points)return null;return {rev:s.rev,points:s.points,criteria:{...s.criteria}};}
                return {rev:s.rev,points:s.points};
            };
            const hostScore=score(raw.hostScore,'attacker'),guestScore=score(raw.guestScore,'defender');
            if(!hostScore||!guestScore)return null;
            const revisions={clockRev:c.rev,hostRev:hostScore.rev,guestRev:guestScore.rev};
            const finish={},applied={};
            for(const role of ['host','guest']){
                const ack=raw.finish?.[role];
                if(ack){if(running(c)||Object.keys(ack).length!==3||!Object.keys(revisions).every(k=>ack[k]===revisions[k]))return null;finish[role]=revisions;}
                if(raw.applied?.[role]===true)applied[role]=true;
            }
            if(Object.keys(applied).length&&!(finish.host&&finish.guest))return null;
            const dice=readDice(raw.dice);
            if(!dice)return null;
            return {id,finish,applied,dice,clock:{rev:c.rev,turn:c.turn,mode:c.mode,duration:c.duration,acc:c.acc,start:c.start,stop:c.stop},hostScore,guestScore};
        }catch(_){return null;}
    }
    const running=c=>c.start>0&&c.stop===0;
    const elapsed=(c,now)=>Math.max(0,c.acc+(c.start?Math.max(0,(c.stop||now)-c.start):0));
    function nextClock(c,action,stamp){
        const n={...c,rev:c.rev+1};
        if(action==='play'&&!running(c)){
            n.acc=elapsed(c,0);n.start=stamp;n.stop=0;
        }else if(action==='pause'&&running(c))n.stop=stamp;
        else if(action==='next'&&c.turn<999)n.turn++;
        else if(action==='prev'&&c.turn>1)n.turn--;
        else throw Error('Azione cronometro non valida.');
        return n;
    }
    function nextScore(s,delta){
        if(s.criteria||![-1,1].includes(delta)||!integer(s.points+delta,0,999))throw Error('Punteggio non valido.');
        return {rev:s.rev+1,points:s.points+delta};
    }
    function format(c,now){
        const ms=c.mode==='down'?c.duration-elapsed(c,now):elapsed(c,now);
        const sec=ms>=0&&c.mode==='down'?Math.ceil(ms/1000):Math.floor(Math.abs(ms)/1000);
        const p=n=>String(n).padStart(2,'0');
        return (ms<0?'-':'')+p(Math.floor(sec/3600))+':'+p(Math.floor(sec%3600/60))+':'+p(sec%60);
    }
    const locked=m=>!!(m?.finish?.host||m?.finish?.guest);
    const final=m=>!!(m?.finish?.host&&m?.finish?.guest);
    const confirmation=m=>{if(!m||running(m.clock))throw Error('Metti in pausa il cronometro.');return {clockRev:m.clock.rev,hostRev:m.hostScore.rev,guestRev:m.guestScore.rev};};
    const result=(m,role)=>{
        if(!final(m)||!['host','guest'].includes(role))throw Error('Risultato non confermato.');
        return {id:'online-'+m.id,score:role==='host'?[m.hostScore.points,m.guestScore.points]:[m.guestScore.points,m.hostScore.points],duration:elapsed(m.clock,0)};
    };
    const rollKey=n=>String(n).padStart(4,'0');
    function readDice(raw){
        const rolls=[];
        if(raw==null)return rolls;
        if(typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['host','guest'].includes(k)))return null;
        for(const role of ['host','guest']){
            if(raw[role]==null)continue;
            if(typeof raw[role]!=='object'||Array.isArray(raw[role]))return null;
            for(const [key,r] of Object.entries(raw[role])){
                if(!/^[0-9]{4}$/.test(key)||key==='0000'||!r||Object.keys(r).length!==2||typeof r.faces!=='string'||!/^[1-6]{1,12}$/.test(r.faces)||!integer(r.at,1,Number.MAX_SAFE_INTEGER))return null;
                rolls.push({key,role,faces:r.faces,at:r.at});
            }
        }
        return rolls.sort((a,b)=>b.at-a.at||a.role.localeCompare(b.role)||b.key.localeCompare(a.key));
    }
    function nextRollKey(rolls,role){
        if(!['host','guest'].includes(role))throw Error('Giocatore non valido.');
        const n=1+rolls.reduce((max,r)=>r.role===role?Math.max(max,Number(r.key)):max,0);
        if(n>9999)throw Error('Limite dei lanci raggiunto.');
        return rollKey(n);
    }
    function rollFaces(count,random){
        if(!integer(count,1,12))throw Error('Scegli da 1 a 12 dadi.');
        let faces='';
        for(let i=0;i<count;i++){
            let n;do{n=random(new Uint8Array(1))[0]}while(n>=252);
            faces+=n%6+1;
        }
        return faces;
    }
    const api=Object.freeze({readDice,nextRollKey,rollFaces,locked,final,confirmation,result,initial,read,running,elapsed,nextClock,nextScore,nextCriterion,criteriaScore,customScore,nextCustomCriterion,options,format});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BCOnlineMatch=api;
})(typeof window==='undefined'?globalThis:window);
