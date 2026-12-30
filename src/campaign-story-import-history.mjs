// Generated from state-storage.js validateCampaignData.
import customScenarios from '../www/js/custom-scenarios.js';
export function validateCampaignData(d){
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
        try{customScenarios.battleSnapshot(b.definition,b.role);if(points!=null)customScenarios.battleTotals(b,points);return true}catch(e){return false}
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
