// Isolated feasibility rules generator. NOT a deployable production ruleset.
import fs from 'node:fs';
const path='tests/campaign/database.rules.json';
const base="root.child('campaignPrototype').child($cid)";
const member="auth != null && auth.token.email_verified == true && auth.token.firebase.sign_in_provider != 'anonymous' && root.child('accountBackups').child(auth.uid).child('closed').val() != true && "+base+".child('members').child(auth.uid).val() == true";
const user=(m,u)=>`(${m}.child('a').val() == ${u} || ${m}.child('b').val() == ${u})`;
const mOld=base+".child('matches').child(newData.val())";
const mNext="newData.parent().parent().child('matches').child(newData.val())";
const oldLock=base+".child('locks').child($uid).val()";
const oldM=base+".child('matches').child("+oldLock+")";
const newParent="newData.parent().parent()";
const final=m=>`${m}.child('result/ackA').val() == true && ${m}.child('result/ackB').val() == true`;
const own='auth.uid == $uid';
const reserve=`data.val() == 'none' && newData.isString() && ${mOld}.child('state').val() == 'accepted' && ${user(mOld,'auth.uid')} && ${user(mOld,'$uid')} && ${mNext}.child('state').val() == 'reserved' && ${newParent}.child('locks').child(${mOld}.child('a').val()).val() == newData.val() && ${newParent}.child('locks').child(${mOld}.child('b').val()).val() == newData.val()`;
const release=`${own} && data.val() != 'none' && newData.val() == 'none' && ${final(oldM)} && ${newParent}.child('applied').child($uid).child(data.val()).val() == true && ${base}.child('applied').child($uid).child(data.val()).val() != true && ${newParent}.child('revisions').child($uid).val() == ${base}.child('revisions').child($uid).val() + 1`;
const m=base+".child('matches').child($mid)";
const stateParent="newData.parent().parent().parent()";
const stateRule=`${member} && ${user(m,'auth.uid')} && data.val() == 'accepted' && newData.val() == 'reserved' && ${stateParent}.child('locks').child(${m}.child('a').val()).val() == $mid && ${stateParent}.child('locks').child(${m}.child('b').val()).val() == $mid`;
const val=(node,k)=>node+".child('"+k+"').val()";
const same=['revision','scoreA','scoreB'].map(k=>val('data',k)+' == '+val('newData',k)).join(' && ');
const proposal=`${val('newData','revision')} == ${val('data','revision')} + 1 && ${val('newData','ackA')} == false && ${val('newData','ackB')} == false`;
const ack=(a,b,party)=>`(${same} && auth.uid == ${m}.child('${party}').val() && ${val('data',a)} == false && ${val('newData',a)} == true && ${val('newData',b)} == ${val('data',b)} && ${val('data','revision')} > 0)`;
const integer=(min,max)=>`newData.isNumber() && newData.val() % 1 == 0 && newData.val() >= ${min} && newData.val() <= ${max}`;
const result={
 '.write':`${member} && ${user(m,'auth.uid')} && ${m}.child('state').val() == 'reserved' && !(${val('data','ackA')} == true && ${val('data','ackB')} == true) && newData.hasChildren(['revision','scoreA','scoreB','ackA','ackB']) && ((${proposal}) || ${ack('ackA','ackB','a')} || ${ack('ackB','ackA','b')})`,
 revision:{'.validate':integer(1,2147483647)},scoreA:{'.validate':integer(0,999)},scoreB:{'.validate':integer(0,999)},ackA:{'.validate':'newData.isBoolean()'},ackB:{'.validate':'newData.isBoolean()'},'$other':{'.validate':false}
};
const revisionRule=`${member} && ${own} && ${oldLock} != 'none' && ${final(oldM)} && newData.isNumber() && newData.val() == data.val() + 1 && ${newParent}.child('locks').child($uid).val() == 'none' && ${newParent}.child('applied').child($uid).child(${oldLock}).val() == true && ${base}.child('applied').child($uid).child(${oldLock}).val() != true`;
const markerParent="newData.parent().parent().parent()";
const markerRule=`${member} && ${own} && !data.exists() && newData.val() == true && ${oldLock} == $mid && ${final(m)} && ${markerParent}.child('locks').child($uid).val() == 'none' && ${markerParent}.child('revisions').child($uid).val() == ${base}.child('revisions').child($uid).val() + 1`;
const read={'.read':member};
const rules={rules:{'.read':false,'.write':false,campaignPrototype:{$cid:{
 metadata:read, members:read, locks:{...read,$uid:{'.write':`${member} && ((${reserve}) || (${release}))`}},
 matches:{...read,$mid:{state:{'.write':stateRule},result}},
 revisions:{...read,$uid:{'.write':revisionRule}},
 applied:{$uid:{'.read':`${member} && ${own}`,$mid:{'.write':markerRule}}},
 summaries:read,full:{$uid:{'.read':`${member} && (${own} || ${base}.child('metadata/visibility').val() == 'full')`}}
}}}};
// Admission proof: pre-authorised synthetic invitations and a single atomic capacity counter.
const apath="root.child('admissionPrototype').child($cid)";
const eligible="auth != null && auth.token.email_verified == true && auth.token.firebase.sign_in_provider != 'anonymous' && "+apath+".child('eligible').child(auth.uid).val() == true && "+apath+".child('members').child(auth.uid).val() != true && root.child('accountBackups').child(auth.uid).child('closed').val() != true";
rules.rules.admissionPrototype={$cid:{
 count:{'.write':eligible+" && newData.val() == data.val() + 1 && newData.val() <= "+apath+".child('limit').val() && newData.parent().child('members').child(auth.uid).val() == true"},
 members:{$uid:{'.write':eligible+" && auth.uid == $uid && newData.val() == true && newData.parent().parent().child('count').val() == "+apath+".child('count').val() + 1"}}
}};
// Step 24.3 role proof, isolated fixtures only. Invitation token lookup/admission service
// deliberately not deployed; the separate admission proof above protects the last seat.
const rp="root.child('rolePrototype').child($cid)";
const validActor="auth != null && auth.token.email_verified == true && auth.token.firebase.sign_in_provider != 'anonymous' && root.child('accountBackups').child(auth.uid).child('closed').val() != true";
const active=validActor+" && "+rp+".child('members').child(auth.uid).child('state').val() == 'active'";
const rAdmin=active+" && "+rp+".child('members').child(auth.uid).child('admin').val() == true";
const founder=rAdmin+" && "+rp+".child('owner').val() == auth.uid";
const changing=rp+".child('status').val() != 'concluded' && "+rp+".child('status').val() != 'archived'";
const target=rp+".child('members').child($uid)";
const roleChange=founder+" && "+changing+" && auth.uid != $uid && "+target+".child('kind').val() == 'player' && "+target+".child('state').val() == 'active' && newData.isBoolean() && newData.val() != data.val()";
const expel=rAdmin+" && "+changing+" && auth.uid != $uid && "+rp+".child('owner').val() != $uid && data.child('admin').val() == false && data.child('state').val() == 'active' && newData.child('state').val() == 'expelled' && newData.child('admin').val() == false && newData.child('kind').val() == data.child('kind').val() && newData.child('reason').isString() && newData.child('reason').val().length > 0 && newData.child('reason').val().length <= 240 && newData.hasChildren(['kind','admin','state','reason'])";
rules.rules.rolePrototype={$cid:{
 metadata:{'.read':active},
 invites:{'.read':rAdmin},
 members:{'.read':rAdmin,$uid:{'.read':validActor+" && auth.uid == $uid",'.write':expel,admin:{'.write':roleChange,'.validate':'newData.isBoolean()'},kind:{'.validate':"newData.val() == data.val()"},state:{'.validate':"newData.val() == 'active' || newData.val() == 'expelled'"},reason:{'.validate':"newData.isString() && newData.val().length <= 240"},'$other':{'.validate':false}}},
 requests:{'.read':rAdmin,$uid:{'.read':validActor+" && auth.uid == $uid"}}
}};
// Step 24.4: audience projection and revision-CAS feasibility proofs only.
const cp="root.child('companyPrototype').child($cid)";
const cpMember=validActor+" && "+cp+".child('members').child(auth.uid).val() == 'active'";
const cpPlayer=cpMember+" && "+cp+".child('players').child(auth.uid).val() == true";
const isOwn="auth.uid == $uid";
const level=cp+".child('visibility').val()";
const canRename=cpPlayer+" && "+isOwn+" && ("+cp+".child('status').val() == 'preparation' || "+cp+".child('status').val() == 'active') && data.exists() && newData.hasChildren(['name','revision','operationId']) && newData.child('revision').val() == data.child('revision').val() + 1 && newData.child('operationId').val() != data.child('operationId').val()";
rules.rules.companyPrototype={$cid:{
 summaries:{'.read':cpMember},
 middle:{$uid:{'.read':cpMember+" && ("+isOwn+" || "+level+" == 'middle' || "+level+" == 'full')"}},
 full:{$uid:{'.read':cpMember+" && ("+isOwn+" || "+level+" == 'full')"}},
 draftCommits:{$uid:{'.read':cpPlayer+" && "+isOwn,".write":canRename,
  name:{'.validate':"newData.isString() && newData.val().length > 0 && newData.val().length <= 60"},
  revision:{'.validate':integer(1,2147483647)},operationId:{'.validate':"newData.isString() && newData.val().length > 0 && newData.val().length <= 128"},'$other':{'.validate':false}
 }}
}};
// Shared invitation proof: an opaque, seeded player token, verified account,
// membership marker and both capacity counters must change atomically. No production rules.
const sp="root.child('sharedInvitePrototype').child($cid)";
const sActor=validActor+" && "+sp+".child('blocked').child(auth.uid).val() != true && !"+sp+".child('members').child(auth.uid).exists() && "+sp+".child('open').val() == true";
const sToken=code=>sp+".child('invites').child("+code+")";
const sAvailable=code=>sToken(code)+".child('enabled').val() == true && "+sToken(code)+".child('expires').val() > now && "+sToken(code)+".child('uses').val() < "+sToken(code)+".child('maxUses').val()";
const sCount=next=>next+".child('count').val() == "+sp+".child('count').val() + 1 && "+next+".child('count').val() <= "+sp+".child('limit').val()";
const sUse=(next,code)=>next+".child('invites').child("+code+").child('uses').val() == "+sToken(code)+".child('uses').val() + 1";
const codeFromCount="newData.parent().child('members').child(auth.uid).val()";
const redeemAt="newData.parent().parent()";
const inviteRoot="newData.parent().parent().parent()";
rules.rules.sharedInvitePrototype={$cid:{
 count:{'.write':sActor+" && newData.parent().child('members').child(auth.uid).isString() && "+sAvailable(codeFromCount)+" && "+sCount("newData.parent()")+" && "+sUse("newData.parent()",codeFromCount)},
 members:{$uid:{'.read':validActor+" && auth.uid == $uid",'.write':sActor+" && auth.uid == $uid && newData.isString() && "+sAvailable("newData.val()")+" && "+sCount(redeemAt)+" && "+sUse(redeemAt,"newData.val()")}},
 invites:{$code:{uses:{'.write':sActor+" && "+sAvailable("$code")+" && "+inviteRoot+".child('members').child(auth.uid).val() == $code && "+sCount(inviteRoot)+" && newData.val() == data.val() + 1"}}}
}};
// 24.4B2: isolated, private asynchronous friendly challenge proof. No roster or score writes.
const fp="root.child('companyPrototype').child($cid)";
const fEligible=uid=>`${fp}.child('members').child(${uid}).val() == 'active' && ${fp}.child('players').child(${uid}).val() == true && ${fp}.child('approved').child(${uid}).val() == true && root.child('accountBackups').child(${uid}).child('closed').val() != true`;
const fParty="(auth.uid == $from || auth.uid == $to)";
const fOpen=`(${fp}.child('status').val() == 'active' || ${fp}.child('status').val() == 'preparation')`;
const fRead=`${validActor} && ${fParty} && ${fEligible('auth.uid')}`;
const fWrite=`${fRead} && $from != $to && ${fOpen} && ${fEligible('$from')} && ${fEligible('$to')} && newData.hasChildren(['state','createdAt']) && ((!data.exists() && auth.uid == $from && newData.child('state').val() == 'requested' && newData.child('createdAt').val() <= now && newData.child('createdAt').val() >= now - 60000) || (data.child('state').val() == 'requested' && newData.child('createdAt').val() == data.child('createdAt').val() && ((auth.uid == $to && (newData.child('state').val() == 'accepted' || newData.child('state').val() == 'declined')) || (auth.uid == $from && newData.child('state').val() == 'cancelled'))))`;
rules.rules.friendlyPrototype={$cid:{$from:{$to:{'.read':fRead,$id:{
'.write':fWrite,
 state:{'.validate':"newData.val() == 'requested' || newData.val() == 'accepted' || newData.val() == 'declined' || newData.val() == 'cancelled'"},
 createdAt:{'.validate':integer(0,9007199254740991)},'$other':{'.validate':false}
}}}}};
// 24.4B2 transport integration: derive the existing room protocol from the unchanged
// production rules, with stricter challenge/revision/identity boundaries. Emulator only.
const fSession="root.child('friendlySessionsPrototype').child($cid).child($from).child($to).child($roomId)";
const fRoom="root.child('friendlyRoomsPrototype').child($cid).child($from).child($to).child($roomId)";
const fSummary=uid=>`${fp}.child('battleSummaries').child(${uid})`;
const fBoth=`(${validActor} && ${fParty} && $from != $to && ${fOpen} && ${fEligible('$from')} && ${fEligible('$to')})`;
const currentRevs=(n)=>`${n}.child('hostRevision').val() == ${fSummary('$from')}.child('revision').val() && ${n}.child('guestRevision').val() == ${fSummary('$to')}.child('revision').val()`;
const stableRevs="newData.child('hostRevision').val() == data.child('hostRevision').val() && newData.child('guestRevision').val() == data.child('guestRevision').val()";
const fresh="data.child('createdAt').val() + 604800000 >= now";
const challengeWrite=`${fBoth} && $roomId.matches(/^[a-f0-9]{32}$/) && newData.hasChildren(['state','createdAt','hostRevision','guestRevision']) && ((!data.exists() && auth.uid == $from && newData.child('state').val() == 'requested' && newData.child('createdAt').val() == now && ${currentRevs('newData')}) || (data.child('state').val() == 'requested' && ${stableRevs} && newData.child('createdAt').val() == data.child('createdAt').val() && ((auth.uid == $to && ((newData.child('state').val() == 'accepted' && ${fresh} && ${currentRevs('data')}) || newData.child('state').val() == 'declined')) || (auth.uid == $from && newData.child('state').val() == 'cancelled'))))`;
rules.rules.friendlySessionsPrototype={$cid:{$from:{$to:{'.read':fRead,$roomId:{
 '.write':challengeWrite,
 state:{'.validate':"newData.val() == 'requested' || newData.val() == 'accepted' || newData.val() == 'declined' || newData.val() == 'cancelled'"},
 createdAt:{'.validate':integer(0,9007199254740991)},hostRevision:{'.validate':integer(1,2147483647)},guestRevision:{'.validate':integer(1,2147483647)},'$other':{'.validate':false}
}}}}};
rules.rules.companyPrototype.$cid.battleSummaries={'.read':cpPlayer};
const productionRules=JSON.parse(fs.readFileSync('database.rules.json','utf8')).rules;
// Coexistence proof: ordinary room/backup/check subtrees kept byte-for-byte identical.
for(const k of ['rooms','accountBackups','connectionChecks'])rules.rules[k]=productionRules[k];
const ordinary=productionRules.rooms.$roomId;
function adapt(value){
 if(typeof value==='string')return value.replaceAll("root.child('rooms').child($roomId)",fRoom);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,k==='.write'?(`${fBoth} && ${fSession}.child('state').val() == 'accepted' && (${adapt(v)})`):adapt(v)]));
 return value;
}
const isolated=adapt(ordinary);
// Friendly room path binds both players immutably at creation. Reuse those
// exact wildcard keys instead of repeatedly dereferencing the room UIDs.
for(const [node,field] of [[isolated.setup.advantage,'.write'],[isolated.setup.advantage,'.validate'],[isolated.setup.scenario,'.write']]){
  for(const [role,key] of [['host','$from'],['guest','$to']])
    node[field]=node[field].replaceAll(".child('companies/'+data.parent().parent().child('"+role+"Uid').val()+'/rating')",".child('companies').child("+key+").child('rating')").replaceAll("data.parent().parent().child('"+role+"Uid').val()",key);
}

const accepted=`${fBoth} && ${fSession}.child('state').val() == 'accepted'`;
function bindRoomPlayers(node){
 for(const [k,v] of Object.entries(node)){
  if(typeof v==='string'){
   for(const [role,key] of [['host','$from'],['guest','$to']])
    node[k]=node[k].replaceAll(fRoom+".child('"+role+"Uid').val()",key);
  }else if(v&&typeof v==='object')bindRoomPlayers(v);
 }
}
bindRoomPlayers(isolated.setup);
bindRoomPlayers(isolated.battle);
isolated['.read']=accepted;
isolated['.write']=`${accepted} && $roomId.matches(/^[a-f0-9]{32}$/) && !data.exists() && newData.exists() && auth.uid == $from && ${fSession}.child('createdAt').val() + 604800000 >= now && ${currentRevs(fSession)} && newData.child('hostUid').val() == $from && newData.child('guestUid').val() == $to && newData.child('state').val() == 'open' && newData.child('companies').child($from).exists() && newData.child('companies').child($to).exists() && !newData.child('presence').exists() && !newData.child('setup').exists() && !newData.child('battle').exists()`;
isolated['.validate']="newData.hasChildren(['version','hostUid','guestUid','state','createdAt','companies'])";
isolated.guestUid={'.write':false,'.validate':"newData.val() == $to"};
isolated.companies.$uid['.write']=false;
isolated.companies.$uid['.validate']=`($uid == $from || $uid == $to) && newData.hasChildren(['name','faction','rating','hasWanderer']) && ${['name','faction','rating','hasWanderer'].map(k=>`newData.child('${k}').val() == ${fSummary('$uid')}.child('summary').child('${k}').val()`).join(' && ')}`;
rules.rules.friendlyRoomsPrototype={$cid:{$from:{$to:{$roomId:isolated}}}};
fs.writeFileSync(path,JSON.stringify(rules,null,2)+'\n');
