// Permanent advancement values are editable only while reconstructing an existing company.
function rosterFieldLocked(a,p){
    if(a.customCompanyDraft===true||typeof p!=='string')return false;
    if(/^(?:infl|oro|wand)$/.test(p))return true;
    if(/^[ht]\.\d+\.(?:model|rank|miss)$/.test(p))return true;
    if(/^[ht]\.\d+\.g\.bw(?:\.\d+)?$/.test(p))return true;
    if(/^[ht]\.\d+\.(?:mod|mfw|xp)(?:\.\d+)?$/.test(p))return true;
    if(/^[ht]\.\d+\.g\.(?:mn|sp|cu|spl|ha|inj|tk)(?:\.\d+)?$/.test(p))return true;
    const match=/^h\.(\d+)\.path$/.exec(p);
    if(match){const u=a.h[+match[1]];return !u||!u.model||!!u.path;}
    return false;
}
const delb=(id,u)=>S.customCompanyDraft===true?`<div class="dr"><label class="skip"><input type="checkbox" data-p="${id}.miss" data-t="c"${u.miss?' checked':''}> Salta prossima partita</label><div><button class="btn" data-del="${id}">${pend==='d'+id?'Conferma rimozione?':'✕ Rimuovi'}</button></div></div>`:u.miss?'<div class="bc-skip-notice" role="status">⚠ Salta la prossima partita</div>':'';
const xpBar=(id,xp)=>{const n=Math.max(0,parseInt(xp)||0),lv=Math.floor(n/5)+1,p=n%5,uu=(id[0]==='h'?S.h:S.t)[+id.slice(2)],bl=uu&&BCAdvancement.pending(uu)>0;if(S.customCompanyDraft===true)return '<div class="xpw"><label>Esperienza già maturata (XP)</label>'+inp(id+'.xp',n,'n','min=0 step=1')+'<small class="mu">Nessun avanzamento automatico durante la preparazione.</small></div>';if(BCAdvancement.ownPath(uu))return `<div class="xpw"><div class="xpb"><span>On Their Own Path · nessun avanzamento</span></div></div>`;return`<div class="xpw"><div class="lvl${bl?' blink':''}" data-lv="${id}" title="${bl?'Tocca per confermare il nuovo livello':'Livello'}"><small>LV</small><b>${lv}</b></div><div class="xpb"><i style="width:${p*20}%"></i><span>${n} XP · ${p}/5</span></div></div>`};
const pic=(b,im,big)=>`<div class="pic${big?' big':''}">${im?`<img src="${esc(isSafeImageData(im)?im:'')}" alt="" data-zoom="1">`:'<div class="ph">Nessuna immagine</div>'}<div><label class="btn">📷 ${im?'Cambia':'Carica'}<input type="file" accept="image/*" data-img="${b}" hidden></label>${im?` <button class="btn" data-rm="${b}">✕</button>`:''}</div></div>`;
const bc=()=>D.bcs.find(b=>b.id===S.bc)||{wargear:[],comp:[],models:[],name:''};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bcProfileLabel=u=>window.BCLegality?.profileLabel(S,u)||u?.model||'';
const bcProfileSelect=(p,opts,u)=>sel(p,opts,u.model)+(bcProfileLabel(u)!==u.model?'<div class="chips"><span>'+esc(bcProfileLabel(u))+'</span></div>':'');
const sel=(p,opts,v,ph='—')=>{opts=opts.slice();if(v&&!opts.includes(v))opts.unshift(v);return`<select data-p="${p}"><option value="">${ph}</option>${opts.map(o=>`<option value="${esc(o)}"${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select>`};
const inp=(p,v,t='text',x='')=>`<input data-p="${p}" data-t="${t}" type="${t==='n'?'number':'text'}" value="${esc(v)}" ${x}>`;
// Use the existing spell-string storage format, retaining range and spell identity.
function spellCastingVariants(list,value){
 const m=String(value||'').match(/^(.*,\s*)(\d+)\+\)$/);
 if(!m)return [];
 const original=list.map(s=>String(s).match(/^(.*,\s*)(\d+)\+\)$/)).find(a=>a&&a[1]===m[1]);
 if(!original)return [];
 const max=Number(original[2]);
 return Array.from({length:Math.max(0,max-1)},(_,i)=>original[1]+(i+2)+'+)');
}
function draftSpellSlot(p,list,value){
 const variants=spellCastingVariants(list,value);
 const options=list.map(s=>spellCastingVariants([s],value).includes(value)?value:s);
 return '<div class="bc-draft-spell">'+sel(p,options,value)+(variants.includes(value)?'<label class="bc-spell-cast">Lancio<select data-p="'+esc(p)+'" aria-label="Valore di lancio di '+esc(value)+'">'+variants.map(v=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(v.match(/\d+\+\)$/)[0].slice(0,-1))+'</option>').join('')+'</select></label>':'')+'</div>';
}
function slots(base,g,S_,opt,open){let o='';const isHero=base.startsWith('h.'),unit=(isHero?S.h:S.t)[+base.slice(2)];for(const k in S_){const list=opt[k];if(!list)continue;
 o+=`<details data-k="${base}.${k}"${(base+'.'+k in OP?OP[base+'.'+k]:open.includes(k))?' open':''}><summary>${S_[k][0]}${k==='bw'&&rosterFieldLocked(S,`${base}.g.${k}.0`)?'':` (${g[k].filter(Boolean).length}/${S_[k][1]})`}</summary>${rosterFieldLocked(S,`${base}.g.${k}.0`)?'<p class="mu" style="font-size:12px">Gestito automaticamente dalle regole della compagnia.</p>':g[k].map((v,i)=>k==='spl'&&S.customCompanyDraft===true?draftSpellSlot(`${base}.g.${k}.${i}`,list,v):sel(`${base}.g.${k}.${i}`,window.BCLegality&&['bw','aw','eq'].includes(k)?window.BCLegality.options(S,unit,isHero,k,i):list,v)).join('')}</details>${g[k].some(Boolean)?`<div class="chips">${g[k].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('')}</div>`:''}`}if(window.BCLegality){const issues=window.BCLegality.warnings(S,unit,isHero);if(issues.length)o+='<p role="status" style="color:var(--tx);border-left:3px solid #d5a34b;padding-left:8px">⚠ '+issues.map(esc).join('<br>')+'</p>'}return o}
function heroCard(h,i){const r=hero(h),b=bc(),path=D.paths[h.path]||[];
 const opt={bw:b.wargear,aw:b.wargear.filter(v=>!(b.awex||[]).includes(v)).concat(b.awadd||[]),eq:Object.keys(D.eq.heroHi),mn:D.minor,sp:path,cu:b.comp,spl:h.path==='Channeling'?D.spells:null,ha:D.heroic,inj:D.injuries};
 return`<div class="card${h.miss?' miss':''}"><h3><span>Eroe ${i+1}</span><span>${r.c.rating} pt</span></h3>
 ${pic('h.'+i,h.img,1)}${inp(`h.${i}.name`,h.name,'text','placeholder="Nome"')}
 <div class="two"><div><label>Profilo base (${h.model?r.c.pr+' pt':'—'})</label>${rosterFieldLocked(S,`h.${i}.model`)?`<div class="chips"><span>${esc(bcProfileLabel(h)||'—')}</span></div>`:bcProfileSelect(`h.${i}.model`,b.models,h)}</div><div><label>Rank</label>${rosterFieldLocked(S,`h.${i}.rank`)?`<div class="chips"><span>${esc(h.rank||'—')}</span></div>`:sel(`h.${i}.rank`,['Leader','Sargente'],h.rank)}</div></div>
 <label>Path</label>${rosterFieldLocked(S,`h.${i}.path`)?`<div class="chips"><span>${esc(h.path||'—')}</span></div>`:sel(`h.${i}.path`,Object.keys(D.paths),h.path)}
 <div class="st" style="margin-top:6px">${LBL.map(l=>`<b>${l}</b>`).join('')}${h.mod.map((m,j)=>rosterFieldLocked(S,`h.${i}.mod.${j}`)?`<input type="text" value="${esc(m)}" readonly aria-label="Modificatore ${esc(LBL[j])}">`:inp(`h.${i}.mod.${j}`,m,'n','step=1')).join('')}${r.tot.map(x=>`<span class="t tt">${x}</span>`).join('')}</div><div style="font-size:10px;color:var(--mu);margin-top:3px">${S.customCompanyDraft===true?'Riga editabile: modificatori':'Riga superiore: modificatori automatici'} · Riga evidenziata: totali</div>
 <label>Might / Will / Fate</label><div class="mfw">${h.mfw.map((m,j)=>mfwStep(i,j,m)).join('')}</div>
 ${slots(`h.${i}`,h.g,HS,opt,[])}
 ${xpBar('h.'+i,h.xp)}${window.hinjHTML?hinjHTML(h):''}${delb('h.'+i,h)}</div>`}
function troopCard(t,i){const r=troop(t),b=bc();
 const opt={bw:b.wargear,aw:b.wargear.filter(v=>!(b.awex||[]).includes(v)).concat(b.awadd||[]),eq:Object.keys(D.eq.troop),inj:D.injuries};
 return`<div class="card${t.miss?' miss':''}"><h3><span>Truppa ${i+1}</span><span>${r.c.rating} pt</span></h3>
 ${pic('t.'+i,t.img,1)}${inp(`t.${i}.name`,t.name,'text','placeholder="Nome"')}
  ${t.vaultTeam?'<div class="bc-vault-team-label">Vault Warden Team</div>':''}
 <label>Profilo base (${t.model?r.c.pr+' pt':'—'})</label>${rosterFieldLocked(S,`t.${i}.model`)?`<div class="chips"><span>${esc(bcProfileLabel(t)||'—')}</span></div>`:bcProfileSelect(`t.${i}.model`,b.models,t)}
 <div class="st" style="margin-top:6px">${LBL.map(l=>`<b>${l}</b>`).join('')}${r.p.slice(0,9).map((x,j)=>`<span class="t">${j===4?r.d:x}</span>`).join('')}</div>
 ${slots(`t.${i}`,t.g,TS,opt,[])}
 ${D.bcMonsterRules&&D.bcMonsterRules[t.model]?`<details><summary>Regole speciali del profilo</summary><p>${esc(D.bcMonsterRules[t.model])}</p></details>`:''}
 ${S.customCompanyDraft===true&&t.model?`<label>Modificatori già ottenuti · Courage / Intelligence</label><div class="two">${[7,8].map(j=>inp(`t.${i}.mod.${j}`,t.mod[j],'n','step=1')).join('')}</div>${!BCAdvancement.ownPath(t)?`<button class="btn pri" data-custom-promote="${i}">Promuovi a eroe</button>`:''}`:''}${xpBar('t.'+i,t.xp)}${delb('t.'+i,t)}</div>`}
