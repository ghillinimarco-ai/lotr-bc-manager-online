(function(root){
    'use strict';
    const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
    const validID=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
    const MAX=86400000*7, CAP=1000000;
    function initial(id,mode,duration){
        if(!validID(id)||!(mode==='up'&&duration===0||mode==='down'&&integer(duration,60000,14400000)&&duration%60000===0))throw Error('Configurazione tempo non valida.');
        return {id,clock:{rev:0,turn:1,mode,duration,acc:0,start:0,stop:0},hostScore:{rev:0,points:0},guestScore:{rev:0,points:0}};
    }
    function read(raw,id){
        if(!raw||raw.id!==id)return null;
        try{
            initial(id,raw.clock.mode,raw.clock.duration);
            const c=raw.clock;
            if(!integer(c.rev,0,CAP)||!integer(c.turn,1,999)||!integer(c.acc,0,MAX)||!integer(c.start,0,Number.MAX_SAFE_INTEGER)||!integer(c.stop,0,Number.MAX_SAFE_INTEGER)||(c.stop!==0&&(!c.start||c.stop<c.start)))return null;
            const score=s=>s&&integer(s.rev,0,CAP)&&integer(s.points,0,999)?{rev:s.rev,points:s.points}:null;
            const hostScore=score(raw.hostScore),guestScore=score(raw.guestScore);
            if(!hostScore||!guestScore)return null;
            return {id,clock:{rev:c.rev,turn:c.turn,mode:c.mode,duration:c.duration,acc:c.acc,start:c.start,stop:c.stop},hostScore,guestScore};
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
        if(![-1,1].includes(delta)||!integer(s.points+delta,0,999))throw Error('Punteggio non valido.');
        return {rev:s.rev+1,points:s.points+delta};
    }
    function format(c,now){
        const ms=c.mode==='down'?c.duration-elapsed(c,now):elapsed(c,now);
        const sec=ms>=0&&c.mode==='down'?Math.ceil(ms/1000):Math.floor(Math.abs(ms)/1000);
        const p=n=>String(n).padStart(2,'0');
        return (ms<0?'-':'')+p(Math.floor(sec/3600))+':'+p(Math.floor(sec%3600/60))+':'+p(sec%60);
    }
    const api=Object.freeze({initial,read,running,elapsed,nextClock,nextScore,format});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BCOnlineMatch=api;
})(typeof window==='undefined'?globalThis:window);
