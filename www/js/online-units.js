(function(root){
    'use strict';
    const clone=x=>JSON.parse(JSON.stringify(x));
    const validUnit=u=>!!u&&(u.model||u.name)&&!u.miss;
    const compactUnit=u=>({bt:Array.isArray(u.bt)?u.bt.slice(0,4):[],bx:Array.isArray(u.bx)?u.bx.slice(0,5).map(Boolean):[],kl:Math.max(0,Number(u.kl)||0)});
    function signature(base){
        return JSON.stringify([base.bc,base.h,base.t,base.wand||'',base.ex?.w||null],(key,v)=>['img','bg','bt','bx','kl','tk'].includes(key)?undefined:v);
    }
    function initial(armyId,base){
        return {v:1,armyId,signature:signature(base),h:base.h.map(()=>compactUnit({})),t:base.t.map(()=>compactUnit({})),ex:{},rr:[false,false],kits:[],compact:!!base.bvc,expanded:[],open:{}};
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
        copy.adv={...adv,rr:[...d.rr]};
        copy.bvc=d.compact;
        return copy;
    }
    function collect(project,d){
        for(const k of ['h','t'])d[k]=project[k].map(compactUnit);
        d.ex={};
        for(const [k,x] of Object.entries(project.ex||{}))if(Array.isArray(x.bt))d.ex[k]=x.bt.slice(0,4);
        return d;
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
    const api=Object.freeze({signature,initial,compatible,projection,collect,mvp,kitAllowed,assignKit,validUnit});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BCOnlineUnits=api;
})(typeof window==='undefined'?globalThis:window);
