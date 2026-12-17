/* ===== PDF (stampa) ===== */
const PW=595,PH=842,PM=36,CWd=523;
const hx=h=>{h=(h||'#000').replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255)};
const dk=(h,f)=>'#'+hx(h).map(v=>Math.round(Math.min(1,v*f)*255).toString(16).padStart(2,'0')).join('');
let _cx;const tw=(s,sz,b,serif=false)=>{try{_cx=_cx||document.createElement('canvas').getContext('2d');_cx.font=(b?'bold ':'')+sz+(serif?'px Times New Roman,serif':'px Helvetica,Arial,sans-serif');return _cx.measureText(String(s)).width}catch(e){return String(s).length*sz*.53}};
const WA={'’':146,'‘':145,'“':147,'”':148,'–':150,'—':151,'•':149,'…':133,'€':128,'−':45,'≤':60};
const win=s=>{let o='';for(const ch of String(s)){const c=ch.charCodeAt(0);o+=c>=32&&c<128||c>=160&&c<256?ch:String.fromCharCode(WA[ch]||(c<32?32:63))}return o.replace(/[\\()]/g,m=>'\\'+m)};
const JC=new Map();
function jp(url){if(JC.has(url))return JC.get(url);let r=null;if(/^data:image\/jpe?g;base64,/.test(url||'')){try{const bin=atob(url.split(',')[1]),n=bin.length,b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=bin.charCodeAt(i);let i=2,w=0,h=0,c=3;
 while(i<n-9){if(b[i]!==255){i++;continue}const m=b[i+1];if(m===255){i++;continue}if(m===1||m>=0xD0&&m<=0xD9){i+=2;continue}
  if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC){h=b[i+5]<<8|b[i+6];w=b[i+7]<<8|b[i+8];c=b[i+9];break}i+=2+(b[i+2]<<8|b[i+3])}
 if(w&&h&&(c===1||c===3))r={b,w,h,c,n:'Im'+(JC.size+1)}}catch(e){}}JC.set(url,r);return r}
// Export-only assets: one compressed JPEG per distinct source; saved photos remain untouched.
const pdfColor=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
function pdfJpeg(src,max=480,bg='#192735'){
 return new Promise((resolve,reject)=>{
  const im=new Image();
  im.onload=()=>{try{
   const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)throw Error('Immagine non valida');
   const scale=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
   const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
   const jpeg=c.toDataURL('image/jpeg',.80);if(!/^data:image\/jpeg;base64,/.test(jpeg))throw Error('JPEG non disponibile');
   resolve(jpeg);
  }catch(e){reject(e)}};
  im.onerror=()=>reject(Error('Immagine non decodificabile'));im.src=src;
 });
}
async function preparePdfAssets(data){
 const photos=new Map(),sources=[data.logo,...(data.h||[]).map(u=>u.img),...(data.t||[]).map(u=>u.img),...Object.values(data.ex||{}).map(u=>u.img)].filter(Boolean);
 for(const src of new Set(sources)){
  if(!isSafeImageData(src))throw Error('Immagine non valida nel PDF');
  photos.set(src,await pdfJpeg(src));
 }
 let emblem='';
 const th=(D.themes||{})[data.bc];
 if(!data.logo&&data.bgt!==false){
  let svg='';
  if(!data.bc&&window.BCRingInscription)svg=BCRingInscription.circle('#ffd24a',false);
  else if(th?.emblem?.d)svg='<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="'+th.emblem.vb+'"><path fill="'+pdfColor(th.emc,'#d6b66a')+'" fill-rule="evenodd" d="'+th.emblem.d+'"/></svg>';
  if(svg)try{emblem=await pdfJpeg('data:image/svg+xml,'+encodeURIComponent(svg),240,pdfColor(th?.cb,'#101923'))}catch(e){console.warn('[PDF emblem]',e)}
 }
 return {photos,emblem};
}
function buildPdf(assets={photos:new Map(),emblem:''}){
 const c1=pdfColor(S.c1,'#1d5a8f'),th=(D.themes||{})[S.bc],accent=dk(c1,Math.min(.73,.31/Math.max(.001,hx(c1).reduce((n,v,i)=>n+v*[.299,.587,.114][i],0)))),INK='#101923',PANEL='#1b2835',PAPER='#f3f0e7',GOLD='#d6b66a',EDGE='#8b6c36',IVORY='#fff6df',MUTED='#bfcbd4',TX='#192633',pages=[],title=String(army().name||'Battle Company');let pg,cy,section;JC.clear();
 const E=s=>pg.c.push(s),rg=h=>hx(h).map(v=>v.toFixed(3)).join(' '),Y=t=>(PH-t).toFixed(2),P=(x,t)=>x.toFixed(2)+' '+Y(t);
 const paint=(path,f,s,lw=.6)=>E((f?rg(f)+' rg ':'')+(s?rg(s)+' RG '+lw+' w ':'')+path+' '+(f&&s?'B':f?'f':'S'));
 const rect=(x,t,w,h,f,s,lw)=>paint(P(x,t+h)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re',f,s,lw);
 const round=(x,t,w,h,r,f,s,lw=.7)=>{
  r=Math.min(r,w/2,h/2);const k=r*.55228475;
  paint(P(x+r,t)+' m '+P(x+w-r,t)+' l '+P(x+w-r+k,t)+' '+P(x+w,t+r-k)+' '+P(x+w,t+r)+' c '+P(x+w,t+h-r)+' l '+P(x+w,t+h-r+k)+' '+P(x+w-r+k,t+h)+' '+P(x+w-r,t+h)+' c '+P(x+r,t+h)+' l '+P(x+r-k,t+h)+' '+P(x,t+h-r+k)+' '+P(x,t+h-r)+' c '+P(x,t+r)+' l '+P(x,t+r-k)+' '+P(x+r-k,t)+' '+P(x+r,t)+' c h',f,s,lw);
 };
 const line=(x,t,x2,t2,c=EDGE,lw=.6)=>E(rg(c)+' RG '+lw+' w '+P(x,t)+' m '+P(x2,t2)+' l S');
 const poly=(ps,f,s)=>paint(ps.map((p,i)=>P(...p)+(i?' l':' m')).join(' ')+' h',f,s);
 const txt=(x,t,str,sz,o={})=>{str=String(str??'');const w=tw(str,sz,o.b,o.serif);if(o.a==='c')x-=w/2;else if(o.a==='r')x-=w;E('BT /'+(o.serif?(o.b?'F4':'F5'):o.i?'F3':o.b?'F2':'F1')+' '+sz+' Tf '+rg(o.c||IVORY)+' rg '+P(x,t)+' Td ('+win(str)+') Tj ET')};
 const wrap=(s,sz,w,b,serif=false)=>{
  const out=[];String(s??'').split('\n').forEach(p=>{let l='';for(let word of p.split(/\s+/).filter(Boolean)){
   if(l&&tw(l+' '+word,sz,b,serif)>w){out.push(l);l=''}
   while(word&&tw(word,sz,b,serif)>w){let n=1;while(n<word.length&&tw(word.slice(0,n+1),sz,b,serif)<=w)n++;out.push(word.slice(0,n));word=word.slice(n)}
   if(word)l=l?l+' '+word:word;
  }if(l||!p)out.push(l)});return out.length?out:[''];
 };
 const fit=(s,sz,w,b,serif=false)=>{s=String(s??'');if(tw(s,sz,b,serif)<=w)return s;while(s.length>1&&tw(s+'…',sz,b,serif)>w)s=s.slice(0,-1);return s+'…'};
 const shield=(x,t,w,h)=>P(x,t)+' m '+P(x+w,t)+' l '+P(x+w,t+h*.60)+' l '+P(x+w/2,t+h)+' l '+P(x,t+h*.60)+' l h';
 const pic=(url,x,t,w,h,sh=false)=>{
  const im=jp(assets.photos?.get(url)||url);if(!im)return false;
  const scale=Math.min(w/im.w,h/im.h),dw=im.w*scale,dh=im.h*scale,dx=x+(w-dw)/2,dy=t+(h-dh)/2;pg.im.add(im.n);
  E('q '+(sh?shield(x,t,w,h):P(x,t+h)+' '+w+' '+h+' re')+' W n '+dw.toFixed(2)+' 0 0 '+dh.toFixed(2)+' '+P(dx,dy+dh)+' cm /'+im.n+' Do Q');return true;
 };
 const frame=(x,t,w,h,fill=PANEL)=>{round(x,t,w,h,8,fill,EDGE,1);round(x+3,t+3,w-6,h-6,5,null,GOLD,.45)};
 const np=sec=>{
  section=sec;pg={c:[],im:new Set()};pages.push(pg);
  rect(0,0,PW,PH,PAPER);round(12,12,PW-24,PH-24,10,null,EDGE,.7);round(17,17,PW-34,PH-34,8,null,GOLD,.4);
  frame(26,26,PW-52,51,INK);round(31,31,PW-62,41,5,accent);
  txt(43,47,'BATTLE COMPANY MANAGER',8,{b:1,c:GOLD});
  txt(43,66,fit(sec.toUpperCase(),18,340,1,true),18,{b:1,serif:true});
  txt(PW-43,47,fit(title.toUpperCase(),8,160,1),8,{a:'r',b:1});
  txt(PW-43,65,fit(bc().name||'',8,165,0),8,{a:'r',c:MUTED});
  line(PM,803,PW-PM,803);poly([[PW/2-3,803],[PW/2,800],[PW/2+3,803],[PW/2,806]],GOLD);
  txt(PM,816,'BATTLE COMPANY MANAGER',7,{b:1,c:TX});txt(PW-PM,816,fit(title,7,210,0)+' · Pagina '+pages.length+' · Dati v'+D.ver.v,7,{a:'r',c:TX});
  cy=89;
 };
 const limit=794,ensure=(h,sec=section)=>{if(cy+h>limit)np(sec.replace(/ \(segue\)$/,'')+' (segue)')};
 const label=s=>{ensure(25);txt(PM,cy+13,s,15,{b:1,serif:true,c:TX});line(PM,cy+18,PW-PM,cy+18);poly([[PW-PM-3,cy+18],[PW-PM,cy+15],[PW-PM+3,cy+18],[PW-PM,cy+21]],EDGE);cy+=26};
 const stat=(x,t,w,l,v)=>{round(x,t,w,27,3,INK,'#64798a',.45);txt(x+w/2,t+9,l,7,{a:'c',b:1,c:MUTED});txt(x+w/2,t+21,v??'—',11,{a:'c',b:1})};
 const mfw=(x,t,w,values)=>{['Might','Will','Fate'].forEach((s,i)=>{const ww=Math.min(66,(w-8)/3),xx=x+i*(ww+4);round(xx,t,ww,18,3,accent,EDGE,.45);txt(xx+5,t+12,s,7);txt(xx+ww-6,t+12,values[i]??'—',9,{a:'r',b:1,c:GOLD})})};
 const xpbar=(x,t,w,u)=>{
  const n=Math.max(0,parseInt(u.xp)||0),lv=Math.floor(n/5)+1,p=n%5,own=window.BCAdvancement?.ownPath(u),pending=window.BCAdvancement?.pending(u)||0;
  if(own){txt(x,t+10,'On Their Own Path · nessun avanzamento',8,{c:GOLD});return}
  if(S.customCompanyDraft===true){txt(x,t+10,n+' XP · compagnia in preparazione',8,{c:GOLD});return}
  round(x,t,33,18,3,GOLD,EDGE);txt(x+16.5,t+12,'LV '+lv,8,{a:'c',b:1,c:INK});
  const bx=x+39,bw=(w-39-8)/5;for(let i=0;i<5;i++)round(bx+i*(bw+2),t,bw,9,2,i<p?GOLD:INK,EDGE,.45);
  txt(bx+(w-39)/2,t+18,n+' XP · '+p+'/5'+(pending?' · '+pending+' in attesa':''),7.5,{a:'c',c:IVORY});
 };
 const portrait=(img,x,t,w,h,isH)=>{
  round(x,t,w,h,4,INK,EDGE,.7);round(x+3,t+3,w-6,h-6,3,accent,'#64798a',.4);
  if(pic(img,x+4,t+4,w-8,h-8))return;
  const cx=x+w/2,head=t+h*.20,r=w*.105,k=r*.55228475;
  paint(P(cx+r,head)+' m '+P(cx+r,head+k)+' '+P(cx+k,head+r)+' '+P(cx,head+r)+' c '+P(cx-k,head+r)+' '+P(cx-r,head+k)+' '+P(cx-r,head)+' c '+P(cx-r,head-k)+' '+P(cx-k,head-r)+' '+P(cx,head-r)+' c '+P(cx+k,head-r)+' '+P(cx+r,head-k)+' '+P(cx+r,head)+' c h',INK);
  poly([[cx-w*.13,t+h*.32],[cx-w*.28,t+h*.47],[cx-w*.20,t+h*.66],[cx-w*.08,t+h*.72],[cx-w*.20,t+h*.84],[cx+w*.20,t+h*.84],[cx+w*.08,t+h*.71],[cx+w*.21,t+h*.61],[cx+w*.27,t+h*.45],[cx+w*.12,t+h*.32]],INK);
  if(isH){line(cx+w*.19,t+h*.67,cx+w*.28,t+h*.18,EDGE,3);line(cx+w*.12,t+h*.56,cx+w*.30,t+h*.59,GOLD,1.5)}
  else{poly([[cx+w*.10,t+h*.42],[cx+w*.31,t+h*.42],[cx+w*.31,t+h*.60],[cx+w*.205,t+h*.71],[cx+w*.10,t+h*.60]],EDGE,INK)}
  txt(cx,t+h-5,'NESSUNA FOTO',5.5,{a:'c',b:1,c:MUTED});
 };
 const rowData=(items,w)=>{
  const result=[];for(const [l,s] of items){const a=wrap(s,8.5,w-136,false),lab=wrap(l,8,124,true);for(let i=0;i<a.length;i+=5){const lines=a.slice(i,i+5);result.push({lab:i?['(segue)']:lab,lines,alert:/Infortuni|Ferite|Salta/.test(l),h:Math.max(lines.length,lab.length)*10+4})}}return result;
 };
 const drawRows=(rr,x,t,w)=>{for(const r of rr){round(x,t,w,r.h-1,3,INK);r.lab.forEach((l,i)=>txt(x+6,t+9+i*10,l,8,{b:1,c:r.alert?'#ffacaa':GOLD}));r.lines.forEach((l,i)=>txt(x+132,t+9+i*10,l,8.5));t+=r.h}return t};
 const lists=(u,SL,ks)=>ks.map(k=>[SL[k]?.[0]||k,(u.g?.[k]||[]).filter(Boolean).join(', ')]).filter(a=>a[1]);
 const statusRows=(u,items)=>{if(u.inj)items.push(['Ferite','Da risolvere']);if(u.injTreatment)items.push(['Ferite','Trattamento in attesa']);if(u.miss)items.push(['Salta partita','Salta la prossima partita']);return items};
 const drawCard=(a)=>{
  const x=PM,w=CWd,iw=w-18,headers=wrap(a.name,13,w-130,true,true),ht=10+headers.length*15,meta=wrap(a.meta,8,w-24,true),mh=meta.length*10+3,body=a.mfw?77:62,base=ht+mh+body+11,rr=rowData(a.items,iw);
  const total=base+rr.reduce((s,r)=>s+r.h,0);
  if(total<=limit-89)ensure(total);
  let index=0,first=true;
  do{
   const continuation=!first,cardBase=continuation?ht+13:base;
   ensure(cardBase+(rr[index]?.h||0)+4);
   let h=cardBase,stop=index;
   while(stop<rr.length&&cy+h+rr[stop].h<=limit){h+=rr[stop].h;stop++}
   if(stop===index&&index<rr.length)throw Error('Riga PDF troppo alta');
   frame(x,cy,w,h,PANEL);round(x+4,cy+4,w-8,ht-3,4,accent,EDGE,.5);
   headers.forEach((s,i)=>txt(x+12,cy+16+i*15,s,13,{b:1,serif:true}));txt(x+w-12,cy+16,fit(a.points,12,100,1,true),12,{a:'r',b:1,serif:true,c:GOLD});
   let t=cy+ht+4;
   if(!continuation){
    meta.forEach((s,i)=>txt(x+11,t+7+i*10,s,8,{b:1,c:a.miss?'#ffacaa':GOLD}));t+=mh;
    const pw=a.mfw?81:65,rx=x+pw+20,rw=w-pw-29,sw=(rw-16)/9;
    portrait(a.img,x+9,t,pw,body-4,!!a.mfw);
    LBL.forEach((l,i)=>stat(rx+i*(sw+2),t,sw,l,a.stats[i]));
    if(a.mfw)mfw(rx,t+30,rw,a.mfw);
    if(a.unit)xpbar(rx,t+(a.mfw?53:33),rw,a.unit);
    else wrap(a.note||'Non guadagna XP',7.5,rw,false).slice(0,2).forEach((s,i)=>txt(rx,t+(a.mfw?61:42)+i*9,s,7.5,{c:MUTED}));
    t+=body+2;
   }else{txt(x+12,t+3,'DETTAGLI (SEGUE)',7,{b:1,c:GOLD});t+=5}
   drawRows(rr.slice(index,stop),x+9,t,iw);
   cy+=h+8;index=stop;first=false;
  }while(index<rr.length);
 };
 const name=u=>u.name||bcProfileLabel(u)||'Senza nome';
 const card=(u,isH)=>{const r=isH?hero(u):troop(u),items=lists(u,isH?HS:TS,isH?['bw','aw','eq','mn','sp','cu',...(u.path==='Channeling'?['spl']:[]),'ha','inj','tk']:['bw','aw','eq','inj','tk']);
  if(!isH&&D.bcMonsterRules?.[u.model])items.push(['Regole speciali',D.bcMonsterRules[u.model]]);
  drawCard({name:name(u),meta:[bcProfileLabel(u)!==name(u)?bcProfileLabel(u):'',u.rank,isH&&u.path?'Path: '+u.path:'',u.vaultTeam?'Vault Warden Team':'',u.miss?'SALTA PROSSIMA PARTITA':''].filter(Boolean).join(' · ')|| (isH?'Eroe':'Truppa'),points:r.c.rating+' pt',img:u.img,stats:isH?r.tot:r.p.slice(0,9).map((v,j)=>j===4?r.d:v),mfw:isH?u.mfw:null,unit:u,items:statusRows(u,items),miss:u.miss});
 };
 const xcard=e=>{const w=e.kind==='Wanderer',st=S.ex?.[e.key]||{},miss=!!(e.miss||e.hmiss),items=(e.info||[]).filter(a=>a[1]).slice();
  if(st.g?.inj?.some(Boolean))items.push(['Infortuni',st.g.inj.filter(Boolean).join(', ')]);
  drawCard({name:e.name,meta:(w?'Wanderer':'Creatura di '+e.owner)+(miss?' · SALTA PROSSIMA PARTITA':''),points:e.temp?'temporaneo':w?(miss?'0 pt':'+70 pt'):'Inclusa',img:st.img,stats:e.stats,mfw:w?e.mfw:null,note:(e.star?'Coraggio uguale a quello dell’eroe · ':'')+'Non guadagna XP',items:statusRows({...st,miss},items),miss});
 };
 // Overview: only the current balances, not the obsolete rating breakdown.
 const hs=S.h.filter(u=>u.model||u.name),ts=S.t.filter(u=>u.model||u.name),tot=rH()+rT()+rW();
 np('Panoramica generale');
 const nm=wrap(title.toUpperCase(),26,CWd-126,true,true),companyLines=wrap(bc().name||'Compagnia non selezionata',12,CWd-126,false,true),bh=Math.max(111,47+nm.length*29+companyLines.length*14);
 ensure(bh);frame(PM,cy,CWd,bh,accent);
 const sx=PM+17,sy=cy+16;
 paint(shield(sx,sy,65,78),pdfColor(th?.cb,INK),GOLD,1);
 if(!pic(S.logo||assets.emblem,sx+3,sy+3,59,68,true)){
  const cx=sx+32.5;poly([[cx,sy+13],[cx+6,sy+30],[cx+20,sy+36],[cx+6,sy+42],[cx,sy+57],[cx-6,sy+42],[cx-20,sy+36],[cx-6,sy+30]],GOLD);
 }
 const tx=PM+100;txt(tx,cy+29,'BATTLE COMPANY'+(bc().race?' · '+bc().race.toUpperCase():''),9,{b:1,c:GOLD});
 nm.forEach((v,i)=>txt(tx,cy+57+i*29,v,26,{b:1,serif:true}));
 companyLines.forEach((v,i)=>txt(tx,cy+61+nm.length*29+i*14-13,v,12,{serif:true}));
 cy+=bh+12;
 const balances=[['Rating totale',tot,'punti'],['Influenza',S.infl??0,'punti'],['Oro',S.oro??0,'punti']],bw=(CWd-16)/3;
 ensure(76);balances.forEach(([l,v,sub],i)=>{const x=PM+i*(bw+8);frame(x,cy,bw,72,INK);txt(x+bw/2,cy+17,l.toUpperCase(),9,{a:'c',b:1,serif:true,c:GOLD});txt(x+bw/2,cy+46,v,27,{a:'c',b:1,serif:true,c:i===2?GOLD:IVORY});txt(x+bw/2,cy+60,sub,8,{a:'c',c:MUTED})});cy+=84;
 label('Gerarchia della compagnia');
 const leader=hs.find(u=>u.rank==='Leader'),sergeants=hs.filter(u=>['Sargente','Sergeant'].includes(u.rank));
 const hierarchy=[['Leader',leader?name(leader):'Non assegnato'],['Sergenti',sergeants.length?sergeants.map(name).join(' · '):'Non assegnati'],['Wanderers',[S.wand||'Nessuno',S.adv?.wd?'Temporaneo: '+S.adv.wd:''].filter(Boolean).join(' · ')]];
 for(const row of rowData(hierarchy,CWd-16)){ensure(row.h+10);frame(PM,cy,CWd,row.h+9,PANEL);drawRows([row],PM+8,cy+4,CWd-16);cy+=row.h+12}
 label('La compagnia');
 if(!hs.length&&!ts.length){txt(PM,cy+12,'Nessun modello inserito.',9,{c:TX});cy+=22}
 const roster=[...hs.map(u=>[u,true]),...ts.map(u=>[u,false])];
 roster.forEach(([u,isH],i)=>{
  const r=isH?hero(u):troop(u),nm=wrap(name(u),10,CWd-92,true),desc=[isH?'Eroe':'Truppa',u.rank,bcProfileLabel(u)!==name(u)?bcProfileLabel(u):'',u.miss?'Salta partita':''].filter(Boolean).join(' · '),ds=wrap(desc,8,CWd-92,false),h=nm.length*12+ds.length*10+9;
  ensure(h+3);round(PM,cy,CWd,h,4,i%2?accent:PANEL,EDGE,.45);
  poly([[PM+9,cy+10],[PM+12,cy+7],[PM+15,cy+10],[PM+12,cy+13]],GOLD);
  nm.forEach((s,j)=>txt(PM+22,cy+12+j*12,s,10,{b:1}));ds.forEach((s,j)=>txt(PM+22,cy+12+nm.length*12+j*10-2,s,8,{c:MUTED}));
  txt(PW-PM-10,cy+17,r.c.rating+' pt',11,{a:'r',b:1,serif:true,c:GOLD});cy+=h+3;
 });
 if(S.notes?.trim()){cy+=8;label('Cronache della compagnia');for(const l of wrap(S.notes,9,CWd-20,false)){ensure(15);txt(PM+6,cy+10,l,9,{c:TX});cy+=13}}
 const EX=extras();if(hs.length||EX.h.length){np('Eroi');hs.forEach(h=>card(h,true));EX.h.forEach(xcard)}
 if(ts.length||EX.t.length){np('Truppe');ts.forEach(t=>card(t,false));EX.t.forEach(xcard)}
 // ---- assemblaggio
 const assemble=(packed=[])=>{
 const imgs=[...JC.values()].filter(Boolean),objs=[],A=s=>s;
 objs[1]=['<< /Type /Catalog /Pages 2 0 R >>'];
 const nImg=imgs.length,base=8+nImg;imgs.forEach((im,i)=>{objs[8+i]=[`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.c===1?'DeviceGray':'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.b.length} >>\nstream\n`,im.b,'\nendstream']});
 const kids=[];pages.forEach((p,i)=>{const cn=base+i*2,pn=cn+1,cs=p.c.join('\n'),z=packed[i];objs[cn]=z&&z.length<cs.length?[`<< /Filter /FlateDecode /Length ${z.length} >>\nstream\n`,z,'\nendstream']:[`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`];
  objs[pn]=[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R /F5 7 0 R >> /XObject << ${[...p.im].map(n=>`/${n} ${8+imgs.findIndex(m=>m.n===n)} 0 R`).join(' ')} >> >> /Contents ${cn} 0 R >>`];kids.push(pn+' 0 R')});
 objs[2]=[`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`];
 objs[3]=['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];objs[4]=['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];objs[5]=['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>'];
 objs[6]=['<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>'];objs[7]=['<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'];
 const out=[],offs=[];let len=0;const push=b=>{if(typeof b==='string'){const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)&255;b=u}out.push(b);len+=b.length};
 push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');for(let i=1;i<objs.length;i++){offs[i]=len;push(`${i} 0 obj\n`);objs[i].forEach(push);push('\nendobj\n')}
 const xo=len;push(`xref\n0 ${objs.length}\n0000000000 65535 f \n`+offs.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
 const res=new Uint8Array(len);let p=0;out.forEach(b=>{res.set(b,p);p+=b.length});return res};
 // The standard PDF Flate filter keeps vector artwork compact. Older WebViews
 // still export the same valid, uncompressed document.
 if(assets.compress&&typeof CompressionStream==='function'){
  const streams=pages.map(async p=>{
   const s=p.c.join('\n'),raw=Uint8Array.from(s,c=>c.charCodeAt(0)&255);
   const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
   return new Uint8Array(await new Response(stream).arrayBuffer());
  });
  return Promise.all(streams).then(assemble,()=>assemble());
 }
 return assemble();
}
let pdfBusy=false;
async function doPdf(){
 if(pdfBusy)return;pdfBusy=true;

    let bytes,fn;

    try{

        const data=S, selected=army();
        checkPortableImages(data);
        const assets=await preparePdfAssets(data);
        if(S!==data||army()!==selected)throw Error('Compagnia cambiata durante l’esportazione');
        fn=`armata-${slug(selected.name)}.pdf`;
        bytes=await buildPdf({...assets,compress:true});

    }catch(e){

        console.error(e);

        toast('Creazione del PDF non riuscita');

        return;

    }finally{

        // Release temporary decoded JPEG images.
        JC.clear();pdfBusy=false;
    }


/* ANDROID NATIVE PDF EXPORT */

if(window.BCNativeExport&&
   BCNativeExport.isNative()){

    try{

        await BCNativeExport.save(fn,bytes);

    }catch(err){

        console.error(
            '[ANDROID-PDF]',err
        );

        toast(
            'Esportazione PDF: '+
            (err.message||String(err))
        );
    }

    return;
}

 if(DL){try{await DL.save({filename:fn,data:bytes});toast('PDF pronto: '+fn)}catch(e){if(!e||e.code!=='declined')toast('Salvataggio non riuscito'+(e&&e.code?' ('+e.code+')':''))}return}
 try{const u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),l=document.createElement('a');l.href=u;l.download=fn;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('PDF pronto: '+fn)}catch(e){toast('Salvataggio non disponibile')}}
