// Canonical campaign store + friendly transport, generated for emulator only.
import fs from 'node:fs';
const production=JSON.parse(fs.readFileSync('database.rules.json','utf8')).rules;
const previous=JSON.parse(fs.readFileSync('tests/campaign/database.rules.json','utf8')).rules;
const rules={'.read':false,'.write':false,accountBackups:production.accountBackups,connectionChecks:production.connectionChecks};
const c="root.child('campaignCloudV1').child($cid)", meta=c+".child('meta')";
const v=(node,p)=>node+".child('"+p+"').val()";
const m=(node,u)=>node+".child('members').child("+u+")";
const oldMember=u=>m(c,u);
const verified="auth != null && auth.token.email_verified == true && auth.token.firebase.sign_in_provider != 'anonymous' && root.child('accountBackups').child(auth.uid).child('closed').val() != true";
const active=u=>v(oldMember(u),'state')+" == 'active'";
const actor=oldMember('auth.uid');
const member=verified+" && "+active('auth.uid');
const admin=member+" && "+v(actor,'admin')+" == true";
const founder=admin+" && "+v(meta,'owner')+" == auth.uid";
const editable="("+v(meta,'status')+" == 'preparation' || "+v(meta,'status')+" == 'active')";
const joining="("+v(meta,'status')+" == 'preparation' || ("+v(meta,'status')+" == 'active' && "+v(meta,'lateJoin')+" == true))";
const enumOf=(...values)=>'('+values.map(x=>`newData.val() == '${x}'`).join(' || ')+')';
const int=(min,max)=>`newData.isNumber() && newData.val() % 1 == 0 && newData.val() >= ${min} && newData.val() <= ${max}`;
const str=(min,max)=>`newData.isString() && newData.val().length >= ${min} && newData.val().length <= ${max}`;
const fields=(...names)=>"newData.hasChildren(["+names.map(x=>"'"+x+"'").join(',')+"])";
const noOther={'$other':{'.validate':false}};
const val=(condition)=>({'.validate':condition});
const metaFields=['schema','owner','name','status','limit','founderPlayer','lateJoin','spectators','companyApproval','visibility','companies','mode','createdAt'];
const newCampaign=`${verified} && !data.exists() && newData.exists() && $cid.matches(/^[a-f0-9]{32}$/) && ${v('newData.child("meta")','owner')} == auth.uid && ${v('newData.child("meta")','status')} == 'preparation' && newData.child('members').child(auth.uid).exists() && !newData.child('invites').exists() && !newData.child('claims').exists() && !newData.child('companies').exists() && !newData.child('rosters').exists() && !newData.child('middle').exists()`.replaceAll('"meta"',"'meta'");
const nextAdmission=n=>n+".child('admission')";
const oldAdmission=nextAdmission(c);
// Express each integer counter transition explicitly; no ternary operator in RTDB rules.
const delta=(n,u,kind,d)=>`${v(nextAdmission(n),'lastUid')} == ${u} && ${v(nextAdmission(n),'revision')} == ${v(oldAdmission,'revision')} + 1 && ((${kind} == 'player' && ${v(nextAdmission(n),'players')} == ${v(oldAdmission,'players')} + ${d} && ${v(nextAdmission(n),'observers')} == ${v(oldAdmission,'observers')}) || (${kind} == 'observer' && ${v(nextAdmission(n),'observers')} == ${v(oldAdmission,'observers')} + ${d} && ${v(nextAdmission(n),'players')} == ${v(oldAdmission,'players')}))`;
const claim=(n,u)=>n+".child('claims').child("+u+").val()";
const invite=(n,t)=>n+".child('invites').child("+t+")";
const join=(n,u)=>{
 const token=claim(n,u), old=invite(c,token), next=invite(n,token), target=m(n,u),kind=v(old,'kind');
 return `(${verified} && auth.uid == ${u} && !${oldMember(u)}.exists() && ${joining} && ${n}.child('claims').child(${u}).isString() && ${v(old,'enabled')} == true && ${v(old,'expiresAt')} > now && ${v(old,'uses')} < ${v(old,'maxUses')} && ${v(next,'uses')} == ${v(old,'uses')} + 1 && ${v(target,'kind')} == ${kind} && ${v(target,'admin')} == false && ${v(target,'state')} == 'active' && ${v(target,'reason')} == '' && ${v(target,'joinedAt')} == now && (${kind} == 'player' || (${kind} == 'observer' && ${v(meta,'spectators')} == true)) && ${delta(n,u,kind,1)} && ${v(nextAdmission(n),'players')} <= ${v(meta,'limit')} && ${v(nextAdmission(n),'observers')} <= 20)`;
};
const stableMember=(n,u)=>['name','kind','joinedAt'].map(p=>v(m(n,u),p)+' == '+v(oldMember(u),p)).join(' && ');
const leave=(n,u)=>{
 const old=oldMember(u), target=m(n,u),kind=v(old,'kind');
 return `(${verified} && ${editable} && ${v(meta,'owner')} != ${u} && ${active(u)} && ${stableMember(n,u)} && ${v(target,'admin')} == false && ((auth.uid == ${u} && ${v(target,'state')} == 'withdrawn') || (${admin} && auth.uid != ${u} && ${v(old,'admin')} == false && ${v(target,'state')} == 'expelled' && ${target}.child('reason').isString() && ${target}.child('reason').val().length > 0)) && ${delta(n,u,kind,-1)})`;
};
const rootFromMember="newData.parent().parent()";
const initialMember=`(!${c}.exists() && $uid == auth.uid && ${v('newData','state')} == 'active' && ${v('newData','admin')} == true && ${v('newData','reason')} == '' && ${v('newData','joinedAt')} == now && ((${v(rootFromMember+'.child("meta")','founderPlayer')} == true && ${v('newData','kind')} == 'player') || (${v(rootFromMember+'.child("meta")','founderPlayer')} == false && ${v('newData','kind')} == 'organizer')))`.replaceAll('"meta"',"'meta'");
const roleChange=`(${founder} && ${editable} && auth.uid != $uid && ${active('$uid')} && ${v('data','kind')} == 'player' && ${stableMember(rootFromMember,'$uid')} && ${v('newData','state')} == ${v('data','state')} && ${v('newData','reason')} == ${v('data','reason')} && ${v('newData','admin')} != ${v('data','admin')})`;
const memberRecord={
 '.write':`newData.exists() && (${join(rootFromMember,'$uid')} || ${leave(rootFromMember,'$uid')} || ${roleChange})`,
 '.validate':fields('name','kind','state','admin','joinedAt','reason')+" && ("+c+".exists() || "+initialMember+")",
 name:val(str(1,40)),kind:val(enumOf('player','observer','organizer')),state:val(enumOf('active','withdrawn','expelled')),admin:val('newData.isBoolean()'),joinedAt:val(int(0,9007199254740991)),reason:val(str(0,240)),...noOther
};
const admissionRecord={
 '.read':member,
 '.write':`newData.exists() && newData.child('lastUid').isString() && (${join('newData.parent()',v('newData','lastUid'))} || ${leave('newData.parent()',v('newData','lastUid'))})`,
 '.validate':fields('players','observers','revision','lastUid')+` && (${c}.exists() || (newData.child('revision').val() == 0 && newData.child('observers').val() == 0 && newData.child('lastUid').val() == auth.uid && ((newData.parent().child('meta').child('founderPlayer').val() == true && newData.child('players').val() == 1) || (newData.parent().child('meta').child('founderPlayer').val() == false && newData.child('players').val() == 0))))`,
 players:val(int(0,20)),observers:val(int(0,20)),revision:val(int(0,2147483647)),lastUid:val(str(1,128)),...noOther
};
const transitions="((data.val() == 'preparation' && (newData.val() == 'active' || newData.val() == 'concluded')) || (data.val() == 'active' && (newData.val() == 'suspended' || newData.val() == 'concluded')) || (data.val() == 'suspended' && (newData.val() == 'active' || newData.val() == 'concluded')) || (data.val() == 'concluded' && newData.val() == 'archived'))";
const metaRecord={'.read':member,'.validate':fields(...metaFields),
 schema:val('newData.val() == 1'),owner:val(str(1,128)),name:val(str(1,80)),status:{'.write':admin+" && "+transitions,'.validate':enumOf('preparation','active','suspended','concluded','archived')},
 limit:val(int(1,20)),founderPlayer:val('newData.isBoolean()'),lateJoin:val('newData.isBoolean()'),spectators:val('newData.isBoolean()'),companyApproval:val('newData.isBoolean()'),visibility:val(enumOf('summary','middle','full')),companies:val(enumOf('new','existing','both')),mode:val(enumOf('free','turns')),createdAt:val('newData.val() == data.val() || newData.val() == now'),...noOther};
const inviteRecord={
 '.read':verified+" && (("+admin+") || (data.child('enabled').val() == true && data.child('expiresAt').val() > now && data.child('uses').val() < data.child('maxUses').val()))",
 '.write':`newData.exists() && ${admin} && ${editable} && $token.matches(/^[a-f0-9]{32}$/) && ((!data.exists() && newData.child('enabled').val() == true && newData.child('uses').val() == 0 && newData.child('expiresAt').val() > now && newData.child('expiresAt').val() <= now + 2592000000 && (newData.child('kind').val() == 'player' || ${v(meta,'spectators')} == true)) || (data.exists() && data.child('enabled').val() == true && newData.child('enabled').val() == false && ${['kind','uses','maxUses','expiresAt'].map(p=>v('data',p)+' == '+v('newData',p)).join(' && ')}))`,
 '.validate':fields('kind','enabled','uses','maxUses','expiresAt'),
 kind:val(enumOf('player','observer')),enabled:val('newData.isBoolean()'),uses:{'.write':join("newData.parent().parent().parent()",'auth.uid')+" && "+claim("newData.parent().parent().parent()",'auth.uid')+" == $token",'.validate':int(0,20)},maxUses:val(int(1,20)),expiresAt:val(int(0,9007199254740991)),...noOther
};
const company=(n,u)=>n+".child('companies').child("+u+")";
const oldCompany=u=>company(c,u);
const player=member+" && "+v(actor,'kind')+" == 'player'";
const ownerCompany=player+" && auth.uid == $uid";
const submit=(n)=>`(${ownerCompany} && ${editable} && (!${oldCompany('$uid')}.exists() || ${v(oldCompany('$uid'),'state')} == 'rejected') && ((!${oldCompany('$uid')}.exists() && ${v(company(n,'$uid'),'revision')} == 1) || (${oldCompany('$uid')}.exists() && ${v(company(n,'$uid'),'revision')} == ${v(oldCompany('$uid'),'revision')} + 1)) && ((${v(meta,'companyApproval')} == true && ${v(company(n,'$uid'),'state')} == 'pending') || (${v(meta,'companyApproval')} == false && ${v(company(n,'$uid'),'state')} == 'approved')) && (${v(meta,'companies')} == 'both' || ${v(meta,'companies')} == ${v(company(n,'$uid'),'origin')}) && ${v(company(n,'$uid'),'reason')} == '' && ${n}.child('rosters').child($uid).isString() && ${n}.child('middle').child($uid).isString())`;
const sameCompany=['revision','origin','summary/name','summary/faction','summary/rating','summary/hasWanderer'].map(p=>v('newData',p)+' == '+v('data',p)).join(' && ');
const review=`(${admin} && ${editable} && auth.uid != $uid && ${active('$uid')} && ${v('data','state')} == 'pending' && (newData.child('state').val() == 'approved' || (newData.child('state').val() == 'rejected' && newData.child('reason').isString() && newData.child('reason').val().length > 0)) && ${sameCompany})`;
const summaryRead=member+` && (auth.uid == $uid || ${v(actor,'admin')} == true || ${v(oldCompany('$uid'),'state')} == 'approved')`;
const rosterRead=member+` && (auth.uid == $uid || ${v(actor,'admin')} == true || (${v(oldCompany('$uid'),'state')} == 'approved' && ${v(meta,'visibility')} == 'full'))`;
const middleRead=member+` && (auth.uid == $uid || ${v(actor,'admin')} == true || (${v(oldCompany('$uid'),'state')} == 'approved' && (${v(meta,'visibility')} == 'full' || ${v(meta,'visibility')} == 'middle')))`;
rules.campaignCloudV1={$cid:{
 '.write':newCampaign,'.validate':fields('meta','admission','members'),
 meta:metaRecord,admission:admissionRecord,
 members:{'.read':member,$uid:memberRecord},
 invites:{'.read':admin,$token:inviteRecord},
 claims:{$uid:{'.read':verified+" && auth.uid == $uid",'.write':join(rootFromMember,'$uid'),'.validate':"newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/)"}},
 companies:{$uid:{
  '.read':summaryRead,'.write':"newData.exists() && ("+submit(rootFromMember)+" || "+review+")",
  '.validate':fields('state','revision','origin','reason','summary'),
  state:val(enumOf('pending','approved','rejected')),revision:val(int(1,2147483647)),origin:val(enumOf('new','existing')),reason:val(str(0,240)),
  summary:{'.validate':fields('name','faction','rating','hasWanderer'),name:val(str(1,60)),faction:val(str(1,120)),rating:val(int(0,1000000)),hasWanderer:val('newData.isBoolean()'),...noOther},...noOther
 }},
 rosters:{$uid:{'.read':rosterRead,'.write':submit(rootFromMember),'.validate':str(2,262144)}},
 middle:{$uid:{'.read':middleRead,'.write':submit(rootFromMember),'.validate':str(2,65536)}},
 ...noOther
}};
rules.campaignIndexV1={$uid:{'.read':verified+" && auth.uid == $uid",$cid:{'.write':verified+" && auth.uid == $uid && (!newData.exists() || (newData.val() == true && newData.parent().parent().parent().child('campaignCloudV1').child($cid).child('members').child($uid).child('state').val() == 'active'))",'.validate':'newData.val() == true'}}};
// Reuse already tested session/room expressions, adapting only their data source and path.
const old="root.child('companyPrototype').child($cid)";
function adapt(x){
 if(typeof x==='string'){
  for(const uid of ['auth.uid','$from','$to']){
   x=x.replaceAll(old+".child('members').child("+uid+").val() == 'active'",c+".child('members').child("+uid+").child('state').val() == 'active'")
      .replaceAll(old+".child('players').child("+uid+").val() == true",c+".child('members').child("+uid+").child('kind').val() == 'player'")
      .replaceAll(old+".child('approved').child("+uid+").val() == true",c+".child('companies').child("+uid+").child('state').val() == 'approved'");
  }
  return x.replaceAll(old+".child('status')",meta+".child('status')").replaceAll(old+".child('battleSummaries')",c+".child('companies')").replaceAll('friendlySessionsPrototype','campaignFriendlySessionsV1').replaceAll('friendlyRoomsPrototype','campaignFriendlyRoomsV1');
 }
 if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,adapt(v)]));
 return x;
}
rules.campaignFriendlySessionsV1=adapt(previous.friendlySessionsPrototype);
rules.campaignFriendlyRoomsV1=adapt(previous.friendlyRoomsPrototype);
// Official invitations remain separate from temporary friendly sessions.
const eligible=u=>active(u)+" && "+v(oldMember(u),'kind')+" == 'player' && "+v(oldCompany(u),'state')+" == 'approved'";
const pair=member+" && ($from == auth.uid || $to == auth.uid) && $from != $to && "+eligible('$from')+" && "+eligible('$to');
const activeFree=v(meta,'status')+" == 'active' && "+v(meta,'mode')+" == 'free'";
const stable=['createdAt','scheduledAt','hostRevision','guestRevision'].map(p=>v('data',p)+' == '+v('newData',p)).join(' && ');
const revisions=v('newData','hostRevision')+' == '+v(oldCompany('$from'),'revision')+' && '+v('newData','guestRevision')+' == '+v(oldCompany('$to'),'revision');
const request="!data.exists() && auth.uid == $from && "+v('newData','state')+" == 'requested' && "+v('newData','createdAt')+" == now && ("+v('newData','scheduledAt')+" == 0 || ("+v('newData','scheduledAt')+" > now && "+v('newData','scheduledAt')+" <= now + 31536000000)) && "+revisions;
const response="data.exists() && "+v('data','state')+" == 'requested' && "+stable+" && ((auth.uid == $from && "+v('newData','state')+" == 'cancelled') || (auth.uid == $to && ("+v('newData','state')+" == 'declined' || ("+v('newData','state')+" == 'accepted' && "+revisions+"))))";
rules.campaignOfficialInvitesV1={$cid:{$from:{$to:{
 '.read':pair,
 $id:{
  '.write':pair+" && "+activeFree+" && $id.matches(/^[a-f0-9]{32}$/) && newData.exists() && (("+request+") || ("+response+"))",
  '.validate':fields('state','createdAt','scheduledAt','hostRevision','guestRevision'),
  state:val(enumOf('requested','accepted','declined','cancelled')),createdAt:val(int(0,9007199254740991)),scheduledAt:val(int(0,9007199254740991)),hostRevision:val(int(1,2147483647)),guestRevision:val(int(1,2147483647)),...noOther
 }
}}}};
fs.writeFileSync('tests/campaign/cloud.rules.json',JSON.stringify({rules})+'\n');
