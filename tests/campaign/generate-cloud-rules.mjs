// Canonical campaign store + friendly transport, generated for emulator only.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {STANDARD_SCENARIOS} from '../../src/campaign-scenarios.mjs';
import {compactRelative,compactAuthPath} from './compact-relative.mjs';
import {compactBoolean} from './compact-boolean.mjs';
import {checkedCompactCampaignPaths,compactCampaignPaths} from './compact-campaign-paths.mjs';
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
const delta=(n,u,kind,d)=>`${v(nextAdmission(n),'lastUid')} == ${u} && ${v(nextAdmission(n),'revision')} == ${v(oldAdmission,'revision')} + 1 && ((${kind} == 'player' && ${v(nextAdmission(n),'players')} == ${v(oldAdmission,'players')} + ${d} && ${v(nextAdmission(n),'observers')} == ${v(oldAdmission,'observers')}) || (${kind} == 'observer' && ${v(nextAdmission(n),'observers')} == ${v(oldAdmission,'observers')} + ${d} && ${v(nextAdmission(n),'players')} == ${v(oldAdmission,'players')})${d===-1?` || (${kind} == 'organizer' && ${v(nextAdmission(n),'players')} == ${v(oldAdmission,'players')} && ${v(nextAdmission(n),'observers')} == ${v(oldAdmission,'observers')})`:''})`;
const claim=(n,u)=>n+".child('claims').child("+u+").val()";
const invite=(n,t)=>n+".child('invites').child("+t+")";
const join=(n,u)=>{
 const token=claim(n,u), old=invite(c,token), next=invite(n,token), target=m(n,u),kind=v(old,'kind');
 return `(${verified} && auth.uid == ${u} && !${oldMember(u)}.exists() && ${joining} && ${n}.child('claims').child(${u}).isString() && ${v(old,'enabled')} == true && ${v(old,'expiresAt')} > now && ${v(old,'uses')} < ${v(old,'maxUses')} && ${v(next,'uses')} == ${v(old,'uses')} + 1 && ${v(target,'kind')} == ${kind} && ${v(target,'admin')} == false && ${v(target,'state')} == 'active' && ${v(target,'reason')} == '' && ${v(target,'joinedAt')} == now && (${kind} == 'player' || (${kind} == 'observer' && ${v(meta,'spectators')} == true)) && ${delta(n,u,kind,1)} && ${v(nextAdmission(n),'players')} <= ${v(meta,'limit')} && ${v(nextAdmission(n),'observers')} <= 20)`;
};
const stableMember=(n,u)=>['name','kind','joinedAt'].map(p=>v(m(n,u),p)+' == '+v(oldMember(u),p)).join(' && ');
const control="root.child('campaignOfficialControlV1').child($cid)";
const leave=(n,u)=>{
 const old=oldMember(u), target=m(n,u),kind=v(old,'kind');
 return `(${verified} && ${editable} && ${v(meta,'owner')} != ${u} && ${active(u)} && !${control}.child('locks').child(${u}).exists() && !${n}.parent().parent().child('campaignOfficialControlV1').child($cid).child('locks').child(${u}).exists() && ${stableMember(n,u)} && ${v(target,'admin')} == false && ${target}.child('departure').exists() && ((auth.uid == ${u} && ${v(target,'state')} == 'withdrawn' && ${v(target,'reason')} == '') || (${admin} && auth.uid != ${u} && ${v(old,'admin')} == false && ${v(target,'state')} == 'expelled' && ${target}.child('reason').isString() && ${target}.child('reason').val().matches(/^.*[A-Za-z0-9].*$/))) && ${delta(n,u,kind,-1)})`;
};
const rootFromMember="newData.parent().parent()";
const initialMember=`(!${c}.exists() && $uid == auth.uid && ${v('newData','state')} == 'active' && ${v('newData','admin')} == true && ${v('newData','reason')} == '' && ${v('newData','joinedAt')} == now && ((${v(rootFromMember+'.child("meta")','founderPlayer')} == true && ${v('newData','kind')} == 'player') || (${v(rootFromMember+'.child("meta")','founderPlayer')} == false && ${v('newData','kind')} == 'organizer')))`.replaceAll('"meta"',"'meta'");
const roleChange=`(${founder} && ${editable} && auth.uid != $uid && ${active('$uid')} && (${v('data','kind')} == 'player' || ${v('data','kind')} == 'organizer') && ${stableMember(rootFromMember,'$uid')} && ${v('newData','state')} == ${v('data','state')} && ${v('newData','reason')} == ${v('data','reason')} && ${v('newData','admin')} != ${v('data','admin')})`;
const memberRecord={
 '.write':`newData.exists() && (${join(rootFromMember,'$uid')} || ${leave(rootFromMember,'$uid')} || ${roleChange})`,
 '.validate':fields('name','kind','state','admin','joinedAt','reason')+" && ("+c+".exists() || "+initialMember+")",
 name:val(str(1,40)),kind:val(enumOf('player','observer','organizer')),state:val(enumOf('active','withdrawn','expelled')),admin:val('newData.isBoolean()'),joinedAt:val(int(0,9007199254740991)),reason:val(str(0,240)),departure:{'.validate':fields('by','at')+" && data.parent().child('state').val() == 'active' && newData.parent().child('state').val() != 'active' && newData.child('by').val() == auth.uid && newData.child('at').val() == now",by:val(true),at:val(true),...noOther},...noOther
};
const admissionRecord={
 '.read':member,
 '.write':`newData.exists() && newData.child('lastUid').isString() && (${join('newData.parent()',v('newData','lastUid'))} || ${leave('newData.parent()',v('newData','lastUid'))})`,
 '.validate':fields('players','observers','revision','lastUid')+` && (${c}.exists() || (newData.child('revision').val() == 0 && newData.child('observers').val() == 0 && newData.child('lastUid').val() == auth.uid && ((newData.parent().child('meta').child('founderPlayer').val() == true && newData.child('players').val() == 1) || (newData.parent().child('meta').child('founderPlayer').val() == false && newData.child('players').val() == 0))))`,
 players:val(int(0,20)),observers:val(int(0,20)),revision:val(int(0,2147483647)),lastUid:val(str(1,128)),...noOther
};
const transitions="((data.val() == 'preparation' && (newData.val() == 'active' || newData.val() == 'concluded')) || (data.val() == 'active' && (newData.val() == 'suspended' || newData.val() == 'concluded')) || (data.val() == 'suspended' && (newData.val() == 'active' || newData.val() == 'concluded')) || (data.val() == 'concluded' && newData.val() == 'archived'))";
const metaRecord={'.read':member,'.validate':fields(...metaFields),
 schema:val('newData.val() == 1'),owner:val(str(1,128)),name:val(str(1,80)),status:{'.write':admin+" && (newData.val() != 'archived' || "+v(meta,'owner')+" == auth.uid) && "+transitions,'.validate':enumOf('preparation','active','suspended','concluded','archived')},
 limit:val(int(1,20)),founderPlayer:val('newData.isBoolean()'),lateJoin:val('newData.isBoolean()'),spectators:val('newData.isBoolean()'),companyApproval:val('newData.isBoolean()'),visibility:val(enumOf('summary','middle','full')),companies:val(enumOf('new','existing','both')),mode:val(enumOf('free','turns')),createdAt:val('newData.val() == data.val() || newData.val() == now'),...noOther};
// B: ownership and one linked immutable event must change in the same update.
// Existing owners are retained as members/admins; no implicit change of roster,
// admission or founderPlayer (historical creation configuration).
// F: recovery is available only to an existing active admin if the old
// owner's irreversible v25 account tombstone is present. No UID reuse.
const recoveryAuthority=admin+" && "+v(meta,'owner')+" != auth.uid && root.child('accountBackups').child("+v(meta,'owner')+").child('closed').val() == true";
const ownershipAuthority="(("+founder+" && "+editable+") || ("+recoveryAuthority+" && newData.val() == auth.uid))";
const ownerTarget="newData.val()",newMeta="newData.parent()",oldMeta="data.parent()";
const eventRef=newMeta+".child('ownerHistory').child("+v(newMeta,'ownerEvent')+")";
const oldEventRef=oldMeta+".child('ownerHistory').child("+v(newMeta,'ownerEvent')+")";
metaRecord.owner['.write']=ownershipAuthority+" && newData.isString() && newData.val().matches(/^[A-Za-z0-9_-]{1,128}$/) && newData.val() != data.val() && "+active(ownerTarget)+" && "+v(oldMember(ownerTarget),'admin')+" == true && root.child('accountBackups').child(newData.val()).child('closed').val() != true && "+v(m("newData.parent().parent()",ownerTarget),'state')+" == 'active' && "+v(m("newData.parent().parent()",ownerTarget),'admin')+" == true && "+v(newMeta,'status')+" == "+v(oldMeta,'status')+" && !"+oldEventRef+".exists() && "+eventRef+".exists()";
const ownerLinkedWrite="(("+verified+" && "+v(meta,'owner')+" == auth.uid) || ("+recoveryAuthority+"))";
metaRecord.ownerEvent={'.write':ownerLinkedWrite+" && newData.exists()",'.validate':"data.parent().exists() && newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/) && "+v(newMeta,'owner')+" != "+v(oldMeta,'owner')+" && !"+oldMeta+".child('ownerHistory').child(newData.val()).exists() && "+newMeta+".child('ownerHistory').child(newData.val()).exists()"};
const historyMeta="newData.parent().parent()",historyOld="data.parent().parent()";
metaRecord.ownerHistory={$op:{'.write':ownerLinkedWrite+" && !data.exists() && newData.exists()",'.validate':fields('from','to','at','previous','reason')+" && "+historyOld+".exists() && "+v(historyMeta,'ownerEvent')+" == $op && $op.matches(/^[a-f0-9]{32}$/) && "+v('newData','from')+" == "+v(historyOld,'owner')+" && "+v('newData','to')+" == "+v(historyMeta,'owner')+" && "+v('newData','from')+" != "+v('newData','to')+" && (("+v('newData','from')+" == auth.uid && !newData.child('recovered').exists()) || ("+v('newData','to')+" == auth.uid && "+v('newData','recovered')+" == true && root.child('accountBackups').child("+v(historyOld,'owner')+").child('closed').val() == true)) && "+v('newData','at')+" == now && ((!"+historyOld+".child('ownerEvent').exists() && "+v('newData','previous')+" == '') || ("+historyOld+".child('ownerEvent').exists() && "+v('newData','previous')+" == "+v(historyOld,'ownerEvent')+"))",from:val(true),to:val(true),at:val(true),previous:val(true),recovered:val('newData.val() == true'),reason:val(str(1,240)+" && newData.val().matches(/^.*[A-Za-z0-9].*$/)"),...noOther}};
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
const submit=(n)=>`(${ownerCompany} && ${editable} && (!${oldCompany('$uid')}.exists() || ${v(oldCompany('$uid'),'state')} == 'rejected') && ((!${oldCompany('$uid')}.exists() && ${v(company(n,'$uid'),'revision')} == 1) || ${v(company(n,'$uid'),'revision')} == ${v(oldCompany('$uid'),'revision')} + 1) && ((${v(company(n,'$uid'),'state')} == 'pending') == (${v(company(n,'$uid'),'origin')} == 'existing' || (${v(meta,'companyApproval')} == true && ${v(meta,'owner')} != auth.uid))) && (${v(meta,'companies')} == 'both' || ${v(meta,'companies')} == ${v(company(n,'$uid'),'origin')}) && ${v(company(n,'$uid'),'reason')} == '' && ${n}.child('rosters').child($uid).isString() && ${n}.child('middle').child($uid).isString())`;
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
  '.validate':fields('state','revision','origin','reason','summary')+" && (newData.child('state').val() != 'rejected' || newData.child('reason').val().length > 0)",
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
const eligible=u=>"root.child('accountBackups').child("+u+").child('closed').val() != true && "+active(u)+" && "+v(oldMember(u),'kind')+" == 'player' && "+v(oldCompany(u),'state')+" == 'approved'";
const pair=member+" && ($from == auth.uid || $to == auth.uid) && $from != $to && "+eligible('$from')+" && "+eligible('$to');
// The only entry point to official play is a validated invitation. In turns
// mode its fixture and reciprocal link must be created/updated atomically.
const officialActive=v(meta,'status')+" == 'active'";
const freeMode=v(meta,'mode')+" == 'free'";
const officialTurnRoot="root.child('campaignTurnsV1').child($cid)";
const openLinkedTurn=n=>v(officialTurnRoot,'head/id')+" == "+v(n,'turnId')+" && !"+officialTurnRoot+".child('rounds').child("+v(n,'turnId')+").child('closed').exists()";
const linkedFixture=(base,n)=>base+".child('campaignTurnFixturesV1').child($cid).child("+v(n,'turnId')+").child('games').child("+v(n,'fixtureId')+")";
const freeInvite=n=>"("+freeMode+" && !"+n+".child('turnId').exists())";
const turnInvite=n=>"("+v(meta,'mode')+" == 'turns' && "+n+".child('turnId').exists() && "+openLinkedTurn(n)+")";
const inviteMode=n=>"("+freeInvite(n)+" || "+turnInvite(n)+")";
const stable=['createdAt','scheduledAt','hostRevision','guestRevision','scenarioIndex','customScenarioSlot','customScenarioPayload','turnId','fixtureId'].map(p=>v('data',p)+' == '+v('newData',p)).join(' && ');
const revisions=v('newData','hostRevision')+' == '+v(oldCompany('$from'),'revision')+' && '+v('newData','guestRevision')+' == '+v(oldCompany('$to'),'revision');
const futureRoot='newData.parent().parent().parent().parent().parent()';
const counterpart=(node,kind,id)=>node+".child('"+kind+"').child($cid).child($from).child($to).child("+id+")";
const selectedCatalogue="root.child('campaignScenarioCatalogueV1').child($cid).child(newData.child('customScenarioSlot').val())";
const customSelection="(!newData.child('customScenarioSlot').exists() || (newData.child('customScenarioPayload').val() == "+v(selectedCatalogue,'payload')+" && "+selectedCatalogue+".exists()))";
const customFields="(newData.child('customScenarioSlot').exists() == newData.child('customScenarioPayload').exists()) && (!newData.child('customScenarioSlot').exists() || !newData.child('scenarioIndex').exists())";
const customSlot=val("newData.isString() && newData.val().matches(/^s([1-9]|[1-3][0-9]|40)$/)");
const customPayload=val(str(2,32768));
const assignedHead="root.child('campaignRankingV1').child($cid).child('head/id')";
const assignedPref="root.child('campaignRankingV1').child($cid).child('versions').child("+assignedHead+".val()).child('scenarioPreference')";
const assignedGuard="(!"+assignedHead+".exists() || "+v(assignedPref,'mode')+" != 'assigned' || (("+v(assignedPref,'mask')+" <= 18 && newData.child('scenarioIndex').val() == "+v(assignedPref,'mask')+") || ("+v(assignedPref,'mask')+" == 19 && newData.child('customScenarioSlot').val() == "+v(assignedPref,'slot')+")))";
const inviteGame=linkedFixture('root','newData'),inviteFutureGame=linkedFixture(futureRoot,'newData');
const inviteMatchKey="$from + '/' + $to + '/' + $id";
const scheduledFree="("+v('newData','scheduledAt')+" == 0 || ("+v('newData','scheduledAt')+" > now && "+v('newData','scheduledAt')+" <= now + 31536000000))";
const fixtureParticipants="(("+v(inviteGame,'a')+" == $from && "+v(inviteGame,'b')+" == $to) || ("+v(inviteGame,'a')+" == $to && "+v(inviteGame,'b')+" == $from))";
const liveFixture=(base,n)=>"!"+linkedFixture(base,n)+".child('decision').exists() && "+v(linkedFixture(base,n),'link')+" == "+inviteMatchKey+" && "+v(linkedFixture(base,n),'date')+" == "+v(n,'scheduledAt');
const scheduledTurn=turnInvite('newData')+" && !"+inviteGame+".child('decision').exists() && !"+inviteFutureGame+".child('decision').exists() && "+fixtureParticipants+" && "+v(inviteGame,'date')+" == "+v('newData','scheduledAt')+" && "+v(inviteFutureGame,'date')+" == "+v('newData','scheduledAt')+" && "+v(inviteFutureGame,'link')+" == "+inviteMatchKey+" && "+v(inviteGame,'link')+" != "+inviteMatchKey+" && (newData.child('scenarioIndex').exists() || newData.child('customScenarioSlot').exists())";
const turnIdField=val("newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/)");
const linkedFields="(newData.child('turnId').exists() == newData.child('fixtureId').exists())";
const request="!data.exists() && !"+counterpart(futureRoot,'campaignFriendlySessionsV1','$id')+".exists() && auth.uid == $from && "+v('newData','state')+" == 'requested' && "+v('newData','createdAt')+" == now && ("+freeInvite('newData')+" && "+scheduledFree+" || "+scheduledTurn+") && "+revisions+" && "+customSelection+" && "+assignedGuard;
const response="data.exists() && "+inviteMode('data')+" && ("+freeMode+" || ("+liveFixture('root','data')+")) && "+v('data','state')+" == 'requested' && "+stable+" && ((auth.uid == $from && "+v('newData','state')+" == 'cancelled') || (auth.uid == $to && ("+v('newData','state')+" == 'declined' || ("+v('newData','state')+" == 'accepted' && "+revisions+"))))";
rules.campaignOfficialInvitesV1={$cid:{$from:{$to:{
 '.read':pair,
 $id:{
  '.write':pair+" && "+officialActive+" && $id.matches(/^[a-f0-9]{32}$/) && newData.exists() && (("+request+") || ("+response+"))",
  '.validate':fields('state','createdAt','scheduledAt','hostRevision','guestRevision')+" && "+customFields+" && "+linkedFields,
  turnId:turnIdField,fixtureId:turnIdField,state:val(enumOf('requested','accepted','declined','cancelled')),createdAt:val(int(0,9007199254740991)),scheduledAt:val(int(0,9007199254740991)),scenarioIndex:val(int(1,18)),customScenarioSlot:customSlot,customScenarioPayload:customPayload,hostRevision:val(int(1,2147483647)),guestRevision:val(int(1,2147483647)),...noOther
 }
}}}};
// A reservation and BOTH locks must appear in one multi-location update.
// Neither lock can be overwritten or removed independently. Every path has a
// per-record grant; nobody can read or write the entire control subtree.
const futureControl='newData.parent().parent().parent().parent()';
const lock=(node,u)=>node+".child('locks').child("+u+")";
const matchKey="$from + '/' + $to + '/' + $id";
const validPair=verified+" && (auth.uid == $from || auth.uid == $to) && $from != $to";
const appointment="root.child('campaignOfficialInvitesV1').child($cid).child($from).child($to).child($id)";
const bothLocked=node=>lock(node,'$from')+".val() == "+matchKey+" && "+lock(node,'$to')+".val() == "+matchKey;
const bothFree=node=>"!"+lock(node,'$from')+".exists() && !"+lock(node,'$to')+".exists()";
const rankingHead="root.child('campaignRankingV1').child($cid).child('head')";
const noChange=['from','to','id','hostRevision','guestRevision','createdAt','rulesVersion','rankingVersion','scenarioIndex','customScenarioSlot','customScenarioPayload'].map(p=>v('newData',p)+' == '+v('data',p)).join(' && ');
const participants=v('newData','from')+" == $from && "+v('newData','to')+" == $to && "+v('newData','id')+" == $id";
const notCancelled=v('newData','cancelFrom')+" == false && "+v('newData','cancelTo')+" == false";
const bothCancelled=v('newData','cancelFrom')+" == true && "+v('newData','cancelTo')+" == true";
const reserve="!data.exists() && "+v('newData','customScenarioSlot')+" == "+v(appointment,'customScenarioSlot')+" && "+v('newData','customScenarioPayload')+" == "+v(appointment,'customScenarioPayload')+" && "+v('newData','scenarioIndex')+" == "+v(appointment,'scenarioIndex')+" && "+v('newData','rankingVersion')+" == "+v(rankingHead,'id')+" && "+pair+" && "+officialActive+" && "+inviteMode(appointment)+" && ("+freeMode+" || "+liveFixture('root',appointment)+" && "+liveFixture(futureControl+".parent().parent()",appointment)+" && "+rankingHead+".child('id').exists()) && "+v(appointment,'state')+" == 'accepted' && "+participants+" && "+revisions+" && (!("+freeMode+") || ("+v('newData','hostRevision')+" == "+v(appointment,'hostRevision')+" && "+v('newData','guestRevision')+" == "+v(appointment,'guestRevision')+")) && "+v('newData','createdAt')+" == now && "+v('newData','state')+" == 'reserved' && "+notCancelled+" && "+bothFree(control)+" && "+bothLocked(futureControl);
const ack="((auth.uid == $from && "+v('data','cancelFrom')+" == false && "+v('newData','cancelFrom')+" == true && "+v('newData','cancelTo')+" == "+v('data','cancelTo')+") || (auth.uid == $to && "+v('data','cancelTo')+" == false && "+v('newData','cancelTo')+" == true && "+v('newData','cancelFrom')+" == "+v('data','cancelFrom')+"))";
const officialRoom=(node,id)=>counterpart(node,'campaignFriendlyRoomsV1',id);
const finalRoom=n=>n+".child('battle').child('finish').child('host').exists() && "+n+".child('battle').child('finish').child('guest').exists()";
const cancel="!("+finalRoom(officialRoom('root','$id'))+") && !("+finalRoom(officialRoom(futureControl+".parent().parent()",'$id'))+") && data.exists() && "+v('data','state')+" == 'reserved' && "+noChange+" && "+ack+" && "+bothLocked(control)+" && (("+bothCancelled+" && "+v('newData','state')+" == 'cancelled' && "+bothFree(futureControl)+") || (!("+bothCancelled+") && "+v('newData','state')+" == 'reserved' && "+bothLocked(futureControl)+"))";
// Keep the known wildcard match path canonical for reversible compaction.
const mkMatch=(node,k)=>node+".child('matches')"+(k===matchKey?".child($from).child($to).child($id)":".child("+k+")");
const lc='newData.parent().parent()';
const oldLockMatch=mkMatch(control,'data.val()'),nextLockMatch=mkMatch(lc,'newData.val()'),releasedMatch=mkMatch(lc,'data.val()');
const matchParticipant=(n,u)=>"("+v(n,'from')+" == "+u+" || "+v(n,'to')+" == "+u+")";
const lockFormat=str(36,290); // Match creation enforces the exact canonical path for both locks.
const lockCreate="!data.exists() && "+lockFormat+" && !"+mkMatch(control,'newData.val()')+".exists() && "+v(nextLockMatch,'state')+" == 'reserved' && "+matchParticipant(nextLockMatch,'$uid')+" && "+matchParticipant(nextLockMatch,'auth.uid');
const lockRelease="data.exists() && !newData.exists() && "+v(oldLockMatch,'state')+" == 'reserved' && "+v(releasedMatch,'state')+" == 'cancelled' && "+matchParticipant(oldLockMatch,'$uid')+" && "+matchParticipant(oldLockMatch,'auth.uid');
rules.campaignOfficialControlV1={$cid:{
 locks:{$uid:{'.read':verified+" && auth.uid == $uid && "+active('$uid'),'.write':verified+" && (("+lockCreate+") || ("+lockRelease+"))",'.validate':lockFormat}},
 matches:{$from:{$to:{$id:{
  '.read':validPair+" && "+active('auth.uid'),
  '.write':validPair+" && $id.matches(/^[a-f0-9]{32}$/) && newData.exists() && (("+reserve+") || ("+cancel+"))",
  '.validate':fields('from','to','id','state','hostRevision','guestRevision','createdAt','rulesVersion','cancelFrom','cancelTo')+" && "+customFields+" && ((newData.child('customScenarioSlot').exists() && newData.child('rulesVersion').val() == 2) || (!newData.child('customScenarioSlot').exists() && newData.child('rulesVersion').val() == 1))",
  from:val("newData.val() == $from"),to:val("newData.val() == $to"),id:val("newData.val() == $id"),
  state:val(enumOf('reserved','cancelled')),hostRevision:val(int(1,2147483647)),guestRevision:val(int(1,2147483647)),createdAt:val(int(0,9007199254740991)),rulesVersion:val('newData.val() == 1 || newData.val() == 2'),customScenarioSlot:customSlot,customScenarioPayload:customPayload,cancelFrom:val('newData.isBoolean()'),cancelTo:val('newData.isBoolean()'),...noOther
 }}}}
}};
// Shared protocol subtree, distinct immutable invitation namespaces; never
// allow a friendly session to borrow an official reservation (or vice versa).
const friendlyInvite=rules.campaignFriendlySessionsV1.$cid.$from.$to.$roomId;
friendlyInvite['.write']=friendlyInvite['.write'].replace('!data.exists() && auth.uid',"!data.exists() && !"+counterpart(futureRoot,'campaignOfficialInvitesV1','$roomId')+".exists() && auth.uid");
const room=rules.campaignFriendlyRoomsV1.$cid.$from.$to.$roomId;
const fSource=counterpart('root','campaignFriendlySessionsV1','$roomId');
const oSource=control+".child('matches').child($from).child($to).child($roomId)";
const fAccepted=v(fSource,'state')+" == 'accepted'";
const oReserved=v(oSource,'state')+" == 'reserved' && "+officialActive;
// Lock membership is enforced by reservation invariants; both source revisions
// are checked at creation, and approved company records are immutable.
const oWritable=oReserved+" && "+v(oSource,'cancelFrom')+" == false && "+v(oSource,'cancelTo')+" == false && !"+oSource+".child('offline').exists()";
const fOnly="!"+counterpart('root','campaignOfficialInvitesV1','$roomId')+".exists()";
const fGuard="("+fAccepted+" && "+fOnly+")";
const oGuard="("+oWritable+" && !"+fSource+".exists())";
const created=fSource+".child('createdAt').val() + 604800000 >= now && "+v(fSource,'hostRevision')+" == "+v(oldCompany('$from'),'revision')+" && "+v(fSource,'guestRevision')+" == "+v(oldCompany('$to'),'revision');
const oRevisions=v(oSource,'hostRevision')+" == "+v(oldCompany('$from'),'revision')+" && "+v(oSource,'guestRevision')+" == "+v(oldCompany('$to'),'revision');
if(!room['.write'].includes(created))throw Error('Room creation pattern changed');
room['.write']=room['.write'].replace(fAccepted,'('+fGuard+' || '+oGuard+')').replace(created,'(('+fGuard+' && '+created+') || ('+oGuard+' && '+oRevisions+' && !'+futureRoot+".child('campaignOfficialControlV1').child($cid).child('matches').child($from).child($to).child($roomId).child('offline').exists()"+'))');
room['.read']=room['.read'].replace(fAccepted,'('+fGuard+' || ('+oReserved+' && !'+fSource+'.exists()))');
function rewriteRoomWrites(n,path=[]){
 for(const [k,value] of Object.entries(n)){
  if(k==='.write'&&typeof value==='string'&&path.length){
   // No client can register progressions or close an official room; only
   // mutual cancellation or a future authoritative application can unlock.
   const friendlyOnly=path[0]==='state'||path.includes('applied');
   n[k]=value.replace(fAccepted,friendlyOnly?fGuard:'('+fGuard+' || '+oGuard+')');
  }else if(value&&typeof value==='object')rewriteRoomWrites(value,[...path,k]);
 }
}
rewriteRoomWrites(room);
// The standard room stays version 1. Only a frozen custom reservation authorizes v2.
const customRoom=oSource+".child('customScenarioSlot').exists()";
room['.validate']+=" && (("+customRoom+" && newData.child('version').val() == 2) || (!"+customRoom+" && newData.child('version').val() == 1))";
room.version=val('newData.val() == 1 || newData.val() == 2');
room.setup.scenario['.validate']="(!"+customRoom+" || newData.child('mode').val() == 'none') && "+room.setup.scenario['.validate'];
for(const side of ['hostScore','guestScore']){
 const score=room.battle[side],branch="newData.child('customValues').exists()";
 // Preserve all v1 rules; custom points require a separate canonical list.
 const start=score['.write'].indexOf("((!data.child('criteria').exists()");
 const end=score['.write'].indexOf(" && !",start);
 if(start<0||end<0)throw Error('Score rule changed');
 // Existing write condition is a single balanced parenthesized expression.
 let depth=0,stop=start;for(;stop<score['.write'].length;stop++){if(score['.write'][stop]==='(')depth++;else if(score['.write'][stop]===')'&&--depth===0){stop++;break;}}
 const old=score['.write'].slice(start,stop);
 score['.write']=score['.write'].slice(0,start)+"((!"+customRoom+" && "+old+") || ("+customRoom+" && "+branch+"))"+score['.write'].slice(stop);
 score['.validate']+=" && (("+customRoom+" && !newData.child('criteria').exists() && ((newData.child('rev').val() == 0 && !"+branch+") || (newData.child('rev').val() > 0 && "+branch+"))) || (!"+customRoom+" && !"+branch+"))";
 score.customValues=val("newData.isString() && newData.val().length <= 201 && newData.val().matches(/^\\[([0-9]{1,3},){0,49}[0-9]{1,3}\\]$/)");
}
room.setup.scenario['.validate']="(!"+oSource+".child('scenarioIndex').exists() || (newData.child('mode').val() == 'manual' && newData.child('index').val() == "+v(oSource,'scenarioIndex')+")) && "+room.setup.scenario['.validate'];
room.setup.advantage['.validate']+=' && (newData.child(\'a\').val() != 1 || (!'+customRoom+' && !'+oSource+".child('scenarioIndex').exists()))";
// Step 24.5C2. The immutable per-player receipt is the authorization link.
// Its creation, own revision increment, roster change and own lock deletion
// must be in the same multi-location update. Old locks cannot authorize
// a receipt for any other encounter; no client may amend a receipt.
const receiptAt=(node,u)=>node+".child('receipts').child("+u+")";
const oldMatchFor=u=>mkMatch(control,lock(control,u)+".val()");
const rootFromCompany=rootFromMember+".parent().parent()";
const futureMatchFor=(u)=>mkMatch(rootFromCompany+".child('campaignOfficialControlV1').child($cid)",lock(control,u)+".val()");
const postGrant=ownerCompany+" && "+v(meta,'status')+" == 'active' && "+lock(control,'$uid')+".exists() && !"+receiptAt(oldMatchFor('$uid'),'$uid')+".exists() && "+receiptAt(futureMatchFor('$uid'),'$uid')+".exists()";
const companyRule=rules.campaignCloudV1.$cid.companies.$uid;
const postCompany=postGrant+" && "+v('data','state')+" == 'approved' && "+v('newData','state')+" == 'approved' && "+v('newData','revision')+" == "+v('data','revision')+" + 1 && "+['origin','reason','summary/name','summary/faction'].map(p=>v('newData',p)+" == "+v('data',p)).join(" && ");
companyRule['.write']="newData.exists() && (("+companyRule['.write']+") || ("+postCompany+"))";
for(const k of ['rosters','middle']){
 const node=rules.campaignCloudV1.$cid[k].$uid;
 node['.write']="("+node['.write']+") || (newData.exists() && "+postGrant+")";
}
const matchRule=rules.campaignOfficialControlV1.$cid.matches.$from.$to.$id;
matchRule.scenarioIndex=val(int(1,18));
matchRule.rankingVersion=val("newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/)");
matchRule['.write']=matchRule['.write'].replace('!data.exists() &&', "!data.exists() && !newData.child('receipts').exists() &&");
matchRule['.write']=matchRule['.write'].replace("!(root.child('campaignFriendlyRoomsV1')","!data.child('receipts').exists() && !newData.child('receipts').exists() && !(root.child('campaignFriendlyRoomsV1')");
const receiptRoot='newData'+'.parent()'.repeat(8), nextCampaign=receiptRoot+".child('campaignCloudV1').child($cid)", nextControl=receiptRoot+".child('campaignOfficialControlV1').child($cid)";
const oldReservation=mkMatch(control,matchKey), oldRoom=officialRoom('root','$id'), oldBattle=oldRoom+".child('battle')";
const oldOwn=oldCompany('$uid'), nextOwn=company(nextCampaign,'$uid');
const receiptScore=(host)=>v('newData','scoreFor')+" == "+v(oldBattle,host?'hostScore/points':'guestScore/points')+" && "+v('newData','scoreAgainst')+" == "+v(oldBattle,host?'guestScore/points':'hostScore/points');
const receiptGuard=verified+" && auth.uid == $uid && "+active('$uid')+" && "+v(oldMember('$uid'),'kind')+" == 'player' && "+officialActive+" && "+v(oldReservation,'state')+" == 'reserved' && "+v(oldReservation,'cancelFrom')+" == false && "+v(oldReservation,'cancelTo')+" == false && "+lock(control,'$uid')+".val() == "+matchKey+" && "+finalRoom(oldRoom)+" && "+v('newData','matchId')+" == "+v(oldBattle,'id')+" && "+v(oldOwn,'state')+" == 'approved' && "+v('newData','revision')+" == "+v(oldOwn,'revision')+" + 1 && "+v(nextOwn,'revision')+" == "+v('newData','revision')+" && "+v(nextOwn,'state')+" == 'approved' && "+v('newData','at')+" == now && !"+lock(nextControl,'$uid')+".exists() && "+nextCampaign+".child('rosters').child($uid).isString() && "+nextCampaign+".child('rosters').child($uid).val() != "+c+".child('rosters').child($uid).val() && "+nextCampaign+".child('middle').child($uid).isString() && (($uid == $from && "+v(oldOwn,'revision')+" == "+v(oldReservation,'hostRevision')+" && "+receiptScore(true)+") || ($uid == $to && "+v(oldOwn,'revision')+" == "+v(oldReservation,'guestRevision')+" && "+receiptScore(false)+"))";
matchRule.receipts={$uid:{
 '.write':"!data.exists() && newData.exists() && "+receiptGuard,
 '.validate':fields('matchId','revision','scoreFor','scoreAgainst','at')+" && (!data.exists() || (newData.child('matchId').val() == data.child('matchId').val() && newData.child('revision').val() == data.child('revision').val() && newData.child('scoreFor').val() == data.child('scoreFor').val() && newData.child('scoreAgainst').val() == data.child('scoreAgainst').val() && newData.child('at').val() == data.child('at').val()))",
 matchId:val("newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/)"),revision:val(int(2,2147483647)),scoreFor:val(int(0,999)),scoreAgainst:val(int(0,999)),at:val(int(0,9007199254740991)),...noOther
}};
// 24.6B3: each participant declares their own local result. Matching, mirrored
// declarations are the immutable consent pair; no room may coexist.
const declaration=(n,u)=>n+".child('offline').child("+u+")";
const offlineFinal=n=>{
 const a=declaration(n,'$from'),b=declaration(n,'$to');
 return a+".exists() && "+b+".exists() && "+v(a,'scenarioKey')+" == "+v(b,'scenarioKey')+" && "+v(a,'scenario')+" == "+v(b,'scenario')+" && "+v(a,'scoreFor')+" == "+v(b,'scoreAgainst')+" && "+v(a,'scoreAgainst')+" == "+v(b,'scoreFor');
};
matchRule['.write']="!data.child('offline').exists() && !newData.child('offline').exists() && ("+matchRule['.write']+")";
const offlineRoot='newData'+'.parent()'.repeat(8);
const offlineGuard=pair+" && auth.uid == $uid && "+officialActive+" && "+v(appointment,'state')+" == 'accepted' && "+v(appointment,'scheduledAt')+" > 0 && "+v(oldReservation,'state')+" == 'reserved' && "+v(oldReservation,'cancelFrom')+" == false && "+v(oldReservation,'cancelTo')+" == false && "+bothLocked(control)+" && !"+oldReservation+".child('receipts').exists() && !"+oldRoom+".exists() && !"+officialRoom(offlineRoot,'$id')+".exists() && !("+offlineFinal(oldReservation)+") && "+v(oldCompany('$from'),'revision')+" == "+v(oldReservation,'hostRevision')+" && "+v(oldCompany('$to'),'revision')+" == "+v(oldReservation,'guestRevision');
matchRule.offline={$uid:{
 '.write':offlineGuard+" && (data.exists() || newData.exists())",
 '.validate':fields('revision','scenario','scenarioKey','scoreFor','scoreAgainst','at')+" && "+v('newData','at')+" == now && (($uid == $from && "+v('newData','revision')+" == "+v(oldReservation,'hostRevision')+") || ($uid == $to && "+v('newData','revision')+" == "+v(oldReservation,'guestRevision')+"))",
 revision:val(int(1,2147483647)),scenario:val(str(1,120)),scenarioKey:val("newData.isString() && newData.val().matches(/^[a-f0-9]{64}$/)"),scoreFor:val(int(0,999)),scoreAgainst:val(int(0,999)),at:val(int(0,9007199254740991)),...noOther
}};
// A standard assignment is fixed by the reservation; require canonical name and hash (no custom definition).
const assignedOffline=STANDARD_SCENARIOS.map((scenario,i)=>{
 const hash=createHash('sha256').update(JSON.stringify({definition:null,scenario})).digest('hex');
 return "(newData.parent().parent().child('scenarioIndex').val() == "+(i+1)+" && newData.child('scenario').val() == '"+scenario+"' && newData.child('scenarioKey').val() == '"+hash+"')";
}).join(' || ');
matchRule.offline.$uid.customScenarioPayload=customPayload;
matchRule.offline.$uid['.validate']+=" && newData.child('customScenarioPayload').val() == "+v(oldReservation,'customScenarioPayload');
matchRule.offline.$uid['.validate']+=" && (!"+oldReservation+".child('scenarioIndex').exists() || ("+assignedOffline+"))";
const offlineReceipt="(!"+oldRoom+".exists() && ("+offlineFinal(oldReservation)+") && "+v('newData','matchId')+" == $id)";
const onlineResult="("+finalRoom(oldRoom)+" && "+v('newData','matchId')+" == "+v(oldBattle,'id')+")";
const ownDeclaration=declaration(oldReservation,'$uid');
const offlineScore=v('newData','scoreFor')+" == "+v(ownDeclaration,'scoreFor')+" && "+v('newData','scoreAgainst')+" == "+v(ownDeclaration,'scoreAgainst');
let offlineReceiptGuard=receiptGuard.replace(finalRoom(oldRoom)+" && "+v('newData','matchId')+" == "+v(oldBattle,'id'),"("+onlineResult+" || "+offlineReceipt+")");
for(const host of [true,false])offlineReceiptGuard=offlineReceiptGuard.replace(receiptScore(host),"((!"+oldReservation+".child('offline').exists() && "+receiptScore(host)+") || ("+offlineReceipt+" && "+offlineScore+"))");
matchRule.receipts.$uid['.write']="!data.exists() && newData.exists() && "+offlineReceiptGuard;
const ownRelease="data.exists() && !newData.exists() && auth.uid == $uid && !"+receiptAt(oldLockMatch,'$uid')+".exists() && "+receiptAt(releasedMatch,'$uid')+".exists()";
const lockRule=rules.campaignOfficialControlV1.$cid.locks.$uid;
lockRule['.write']="("+lockRule['.write']+") || ("+verified+" && "+ownRelease+")";

// Terminal closure seals the campaign, never deletes historical locks/receipts.
// Normal closure is possible only with no pending official locks. A forced
// closure requires an immutable reason and author in the same atomic update.
const closure=rules.campaignCloudV1.$cid.meta;
closure.status['.write']+=" && (newData.val() != 'concluded' || !"+control+".child('locks').exists() || newData.parent().child('closure').exists())";
closure.closure={'.write':admin+" && !data.exists() && newData.exists() && ("+v(meta,'status')+" == 'preparation' || "+v(meta,'status')+" == 'active' || "+v(meta,'status')+" == 'suspended') && newData.parent().child('status').val() == 'concluded'",
 '.validate':fields('by','at','reason')+" && newData.parent().child('status').val() == 'concluded' && newData.child('by').val() == auth.uid && newData.child('at').val() == now",
 by:val(str(1,128)),at:val(int(0,9007199254740991)),reason:val(str(1,240)),...noOther};
rules.campaignOfficialControlV1.$cid.locks['.read']=admin;
const unsealed="("+v(meta,'status')+" == 'active' || "+v(meta,'status')+" == 'suspended')";
matchRule['.write']="("+matchRule['.write']+") && "+unsealed;
lockRule['.write']="("+lockRule['.write']+") && "+unsealed;
// 24.7B1: publish a version and advance its head in the same atomic update.
// No parent write grants; members read only this public campaign configuration.
const nextHead="newData.parent().parent().child('head')";
const headVersion="newData.parent().child('versions').child(newData.child('id').val())";
const oldHeadVersion="root.child('campaignRankingV1').child($cid).child('versions').child(newData.child('id').val())";
const rankingId="newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/)";
const currentRankHead="root.child('campaignRankingV1').child($cid).child('head')";
const currentNarrative="root.child('campaignRankingV1').child($cid).child('versions').child("+v(currentRankHead,'id')+").child('narrativeRules')";
const retainNarrative="(newData.child('narrativeRules').exists() || !"+currentRankHead+".exists() || !"+currentNarrative+".exists())";
const currentPreference="root.child('campaignRankingV1').child($cid).child('versions').child("+v(currentRankHead,'id')+").child('scenarioPreference')";
const retainPreference="(newData.child('scenarioPreference').exists() || !"+currentRankHead+".exists() || !"+currentPreference+".exists())";
const rankWrite=admin+" && "+editable+" && newData.exists()";
const nextSeq="((!data.exists() && newData.child('seq').val() == 1) || (data.exists() && newData.child('seq').val() == data.child('seq').val() + 1))";
const rankPointFields=['majorLoss','loss','draw','win','majorWin'];
const rankTies=['tie1','tie2','tie3','tie4'];
const sortedPoints="newData.child('loss').val() <= newData.child('draw').val() && newData.child('draw').val() <= newData.child('win').val() && (newData.child('scale').val() == 3 || (newData.child('majorLoss').val() <= newData.child('loss').val() && newData.child('win').val() <= newData.child('majorWin').val()))";
const uniqueTies=rankTies.flatMap((a,i)=>rankTies.slice(i+1).map(b=>"("+v('newData',a)+" == 'none' || "+v('newData',a)+" != "+v('newData',b)+")")).join(' && ');
rules.campaignRankingV1={$cid:{
 '.read':member,
 head:{'.write':rankWrite+" && "+nextSeq+" && !"+oldHeadVersion+".exists() && "+headVersion+".exists() && "+v(headVersion,'seq')+" == "+v('newData','seq'),
 '.validate':fields('id','seq'),id:val(rankingId),seq:val(int(1,1000)),...noOther},
 versions:{$ver:{'.write':rankWrite+" && !data.exists() && $ver.matches(/^[a-f0-9]{32}$/) && "+v(nextHead,'id')+" == $ver && "+v(nextHead,'seq')+" == "+v('newData','seq'),
 '.validate':fields('seq','by','at','scale','threshold',...rankPointFields,'method','bestN','minPlayed','replacement',...rankTies)+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now && "+sortedPoints+" && "+uniqueTies+" && "+retainNarrative+" && "+retainPreference,
 seq:val(int(1,1000)),by:val(str(1,128)),at:val(int(0,9007199254740991)),scale:val('newData.val() == 3 || newData.val() == 5'),threshold:val(int(1,999)),
 ...Object.fromEntries(rankPointFields.map(k=>[k,val(int(-99,99))])),
 method:val(enumOf('total','average','best')),bestN:val(int(1,100)),minPlayed:val(int(0,100)),replacement:val(enumOf('retain','reset')),
 ...Object.fromEntries(rankTies.map(k=>[k,val(enumOf('none','wins','difference','scored','played'))])),honorRoll:val('newData.isBoolean()'),narrativeRules:val(str(0,4000)),scenarioPreference:{'.validate':fields('mode','mask')+" && (newData.child('mode').val() != 'off' || newData.child('mask').val() == 262143) && (((newData.child('mode').val() == 'assigned' && newData.child('mask').val() == 19 && newData.child('slot').exists()) || (!newData.child('slot').exists() && (newData.child('mode').val() != 'assigned' || newData.child('mask').val() <= 18))))",mode:val(enumOf('off','random','random-unique','assigned')),mask:val(int(1,262143)),slot:val(customSlot['.validate']+" && root.child('campaignScenarioCatalogueV1').child($cid).child(newData.val()).exists()"),...noOther},...noOther}},...noOther
}};
// 24.7B2: a versioned final result and its ledger entry are one atomic
// transition. The shared ledger stores only public scores and provenance.
const ledger=(n,id)=>counterpart(n,'campaignResultLedgerV1',id);
const ledgerRoot='newData'+'.parent()'.repeat(5);
const ledgerRoom=officialRoom(ledgerRoot,'$id'),ledgerBattle=ledgerRoom+".child('battle')";
const ledgerReservation=mkMatch(ledgerRoot+".child('campaignOfficialControlV1').child($cid)",matchKey);
const lOnline=finalRoom(ledgerRoom)+" && !"+ledgerReservation+".child('offline').exists() && "+v('newData','source')+" == 'online' && "+v('newData','matchId')+" == "+v(ledgerBattle,'id')+" && "+v('newData','scoreFrom')+" == "+v(ledgerBattle,'hostScore/points')+" && "+v('newData','scoreTo')+" == "+v(ledgerBattle,'guestScore/points');
const lOffline="!"+ledgerRoom+".exists() && "+offlineFinal(ledgerReservation)+" && "+v('newData','source')+" == 'offline' && "+v('newData','matchId')+" == $id && "+v('newData','scoreFrom')+" == "+v(declaration(ledgerReservation,'$from'),'scoreFor')+" && "+v('newData','scoreTo')+" == "+v(declaration(ledgerReservation,'$to'),'scoreFor');
rules.campaignResultLedgerV1={$cid:{'.read':member,$from:{$to:{$id:{
 '.write':member+" && ($from == auth.uid || $to == auth.uid) && $from != $to && "+unsealed+" && !data.exists() && newData.exists() && "+v(oldReservation,'state')+" == 'reserved' && "+v(oldReservation,'cancelFrom')+" == false && "+v(oldReservation,'cancelTo')+" == false && "+v('newData','version')+" == "+v(oldReservation,'rankingVersion')+" && ("+lOnline+" || "+lOffline+")",
 '.validate':fields('version','source','matchId','scoreFrom','scoreTo','at')+" && "+v('newData','at')+" == now",
 version:val(rankingId),source:val(enumOf('online','offline')),matchId:val(rankingId),scoreFrom:val(int(0,999)),scoreTo:val(int(0,999)),at:val(int(0,9007199254740991)),...noOther
}}}}};
// The second confirmation cannot succeed without the corresponding entry.
// This also protects against outdated clients and simultaneous confirmations.
const finishRoot='newData'+'.parent()'.repeat(8);
for(const role of ['host','guest']){
 const finish=room.battle.finish[role],other=role==='host'?'guest':'host';
 finish['.validate']+=" && (!"+oSource+".child('rankingVersion').exists() || !newData.parent().child('"+other+"').exists() || "+ledger(finishRoot,'$roomId')+".exists())";
}
matchRule.offline.$uid['.validate']+=" && (!"+oldReservation+".child('rankingVersion').exists() || !("+offlineFinal("newData.parent().parent()")+") || "+ledger(offlineRoot,'$id')+".exists())";
// 24.7C2: append-only public adjustments. A direct award to another player
// is recorded with its decision atomically; self proposals require a distinct admin.
const adjustmentActive=v(meta,'status')+" == 'active'";
const adjustmentTarget=v('newData','player');
const adjustmentTargetOK=u=>active(u)+" && "+v(oldMember(u),'kind')+" == 'player' && "+v(oldCompany(u),'state')+" == 'approved'";
const adjustmentHead="root.child('campaignRankingV1').child($cid).child('head/id')";
const adjustmentReason=str(1,240)+" && newData.val().matches(/.*[A-Za-z0-9].*/)";
const decisionNode="newData.child('decision')";
const initAdjustment=admin+" && "+adjustmentActive+" && !data.exists() && newData.exists() && $op.matches(/^[a-f0-9]{32}$/) && "+v('newData','by')+" == auth.uid && "+adjustmentTargetOK(adjustmentTarget)+" && "+adjustmentHead+".exists() && "+v('newData','version')+" == "+adjustmentHead+".val() && (("+adjustmentTarget+" == auth.uid && !"+decisionNode+".exists()) || ("+adjustmentTarget+" != auth.uid && "+decisionNode+".exists() && "+v(decisionNode,'state')+" == 'approved' && "+v(decisionNode,'by')+" == auth.uid))";
const parentPlayer=v('data.parent()','player'),parentAuthor=v('data.parent()','by');
rules.campaignRankingAdjustmentsV1={$cid:{'.read':member,$op:{
 '.write':initAdjustment,
 '.validate':fields('player','companyId','by','at','version','points','reason')+" && "+v('newData','companyId')+" == "+adjustmentTarget+" && (data.exists() || "+v('newData','at')+" == now)",
 player:val(str(1,128)+" && newData.val().matches(/^[A-Za-z0-9_-]{1,128}$/)"),
 companyId:val(str(1,128)),by:val(str(1,128)),at:val(int(1,9007199254740991)),version:val(rankingId),
 points:val(int(-999,999)+" && newData.val() != 0"),reason:val(adjustmentReason),
 decision:{
  '.write':admin+" && "+adjustmentActive+" && data.parent().exists() && !data.exists() && newData.exists() && "+parentAuthor+" == "+parentPlayer+" && auth.uid != "+parentAuthor+" && ("+v('newData','state')+" == 'rejected' || ("+adjustmentTargetOK(parentPlayer)+"))",
  '.validate':fields('state','by','at','reason')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now",
  state:val(enumOf('approved','rejected')),by:val(str(1,128)),at:val(int(1,9007199254740991)),reason:val(adjustmentReason),...noOther
 },...noOther
}}};
// 24.8B: one immutable, voluntarily shared narrative by each combatant.
const narrativeLedger="root.child('campaignResultLedgerV1').child($cid).child($from).child($to).child($id)";
rules.campaignNarrativesV1={$cid:{'.read':member,$from:{$to:{$id:{$uid:{
 '.write':member+" && "+v(actor,'kind')+" == 'player' && "+v(meta,'status')+" == 'active' && auth.uid == $uid && ($from == auth.uid || $to == auth.uid) && $from != $to && $id.matches(/^[a-f0-9]{32}$/) && "+narrativeLedger+".exists() && !data.exists() && newData.exists()",
 '.validate':fields('text','at')+" && "+v('newData','at')+" == now",
 text:val(str(1,1500)+" && newData.val().matches(/.*[A-Za-z0-9].*/)"),
 at:val(int(1,9007199254740991)),...noOther
}}}}}};
// 24.9R: shared append-only administrator events; existing adjustments remain authoritative.
const eventAdjustment="root.child('campaignRankingAdjustmentsV1').child($cid).child(newData.val())";
rules.campaignRankingV1.$cid.events={$id:{
 '.write':admin+" && "+v(meta,'status')+" == 'active' && $id.matches(/^[a-f0-9]{32}$/) && !data.exists() && newData.exists()",
 '.validate':fields('by','at','text')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now",
 by:val(true),at:val(true),
 text:val(str(1,1500)+" && newData.val().matches(/.*[A-Za-z0-9].*/)"),
 adjustment:val("newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/) && "+v(eventAdjustment+".child('decision')",'state')+" == 'approved'"),
 ...noOther
}};
// 24.8C: private per-user flags only; no client-writable notifications.
rules.campaignNotificationReadV1={$cid:{$uid:{
 '.read':member+" && auth.uid == $uid",
 $id:{'.write':member+" && auth.uid == $uid && $id.matches(/^[A-Za-z0-9_~-]{1,450}$/) && newData.val() == true",'.validate':'newData.isBoolean() && newData.val() == true'}
}}};
// 24.9D: bounded append-only catalogue of plain-data custom scenario copies.
 // RTDB cannot parse JSON strings; clients must validate and quarantine malformed definitions.
rules.campaignScenarioCatalogueV1={$cid:{'.read':member,$slot:{
 '.write':admin+" && "+editable+" && $slot.matches(/^s([1-9]|[1-3][0-9]|40)$/) && !data.exists() && newData.exists()",
 '.validate':fields('by','at','payload')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now",
 by:val(str(1,128)),at:val(int(1,9007199254740991)),payload:val(str(2,32768)),...noOther
}}};
// 24.9E: append-only player proposals and exactly one administrative decision.
const proposalSlot="$slot.matches(/^s([1-9]|[1-3][0-9]|40)$/)";
const decisionSlot=v('newData','slot');
const oldCatalogue="root.child('campaignScenarioCatalogueV1').child($cid).child("+decisionSlot+")";
const newCatalogue="newData.parent().parent().parent().parent().child('campaignScenarioCatalogueV1').child($cid).child("+decisionSlot+")";
rules.campaignScenarioProposalsV1={$cid:{'.read':member,$slot:{
 '.write':member+" && "+editable+" && "+v(actor,'kind')+" == 'player' && "+proposalSlot+" && !data.exists() && newData.exists() && !newData.child('decision').exists()",
 '.validate':fields('by','at','payload')+" && (data.exists() || ("+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now))",
 by:val(str(1,128)),at:val(int(1,9007199254740991)),payload:val(str(2,32768)),
 decision:{
  '.write':admin+" && "+editable+" && data.parent().exists() && !data.exists() && newData.exists() && "+v('data.parent()','by')+" != auth.uid",
  '.validate':fields('state','by','at','slot','reason')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now && (("+v('newData','state')+" == 'rejected' && "+decisionSlot+" == '') || ("+v('newData','state')+" == 'approved' && "+decisionSlot+".matches(/^s([1-9]|[1-3][0-9]|40)$/) && !"+oldCatalogue+".exists() && "+v(newCatalogue,'payload')+" == "+v('data.parent()','payload')+" && "+v(newCatalogue,'by')+" == auth.uid && "+v(newCatalogue,'at')+" == now))",
  state:val(enumOf('approved','rejected')),by:val(str(1,128)),at:val(int(1,9007199254740991)),slot:val(str(0,3)),reason:val(str(1,240)),...noOther
 },...noOther
}}};
// 24.10B: separate turn configuration and immutable round snapshots.
// Official matches in turns mode remain disabled until linked to fixtures.
const turnRoot="root.child('campaignTurnsV1').child($cid)";
const turnMode=v(meta,'mode')+" == 'turns'";
const turnAdmin=admin+" && "+turnMode;
const turnActive=turnAdmin+" && "+v(meta,'status')+" == 'active'";
const turnSettings=turnRoot+".child('settings')";
const turnHead=turnRoot+".child('head')";
const oldTurn=turnRoot+".child('rounds').child("+v(turnHead,'id')+")";
const oldTurnClosed="(!"+turnHead+".exists() || "+oldTurn+".child('closed').exists())";
const nextRound="newData.parent().child('rounds').child("+v('newData','id')+")";
const oldNextRound=turnRoot+".child('rounds').child("+v('newData','id')+")";
const turnParent='newData.parent().parent()';
const pairing=()=>val(enumOf('free','manual','random'));
const battles=()=>val(int(1,20));
const turnRevision=()=>val(int(1,1000000));
const turnSeq=()=>val(int(1,1000));
const settingsMatch=n=>['pairing','battles','revision'].map(k=>v(n,k)+' == '+v(turnSettings,k)).join(' && ');
const closureFuture="newData"+".parent()".repeat(5);
const noFixtures="!"+closureFuture+".child('campaignTurnFixturesV1').child($cid).child($turn).child('slots').exists() && !"+closureFuture+".child('campaignOfficialControlV1').child($cid).child('locks').exists()";
rules.campaignTurnsV1={$cid:{
 '.read':member+" && "+turnMode,
 settings:{
  '.write':turnAdmin+" && "+editable+" && newData.exists() && ((!data.exists() && "+v('newData','revision')+" == 1) || (data.exists() && "+v('newData','revision')+" == "+v('data','revision')+" + 1))",
  '.validate':fields('pairing','battles','revision','by','at')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now",
  pairing:pairing(),battles:battles(),revision:turnRevision(),by:val(str(1,128)),at:val(int(1,9007199254740991)),...noOther
 },
 head:{
  '.write':turnActive+" && newData.exists() && "+turnSettings+".exists() && "+oldTurnClosed+" && "+nextSeq+" && !"+oldNextRound+".exists() && "+nextRound+".exists() && "+v(nextRound,'seq')+" == "+v('newData','seq'),
  '.validate':fields('id','seq'),id:val(rankingId),seq:turnSeq(),...noOther
 },
 rounds:{$turn:{
  '.write':turnActive+" && !data.exists() && newData.exists() && $turn.matches(/^[a-f0-9]{32}$/) && "+turnSettings+".exists() && "+oldTurnClosed+" && "+v(turnHead,'id')+" != $turn && "+v(turnParent,'head/id')+" == $turn && "+v(turnParent,'head/seq')+" == "+v('newData','seq')+" && !newData.child('closed').exists()",
  '.validate':fields('seq','revision','pairing','battles','by','at')+" && (data.exists() || ("+settingsMatch('newData')+" && "+settingsMatch(turnParent+".child('settings')")+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now))",
  seq:turnSeq(),revision:turnRevision(),pairing:pairing(),battles:battles(),by:val(str(1,128)),at:val(int(1,9007199254740991)),
  closed:{
   '.write':turnActive+" && data.parent().exists() && !data.exists() && newData.exists() && "+v(turnHead,'id')+" == $turn && "+noFixtures+" && !"+control+".child('locks').exists()",
   '.validate':fields('by','at','reason')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now",
   by:val(str(1,128)),at:val(int(1,9007199254740991)),reason:val(str(1,240)+" && newData.val().matches(/.*[A-Za-z0-9].*/)"),...noOther
  },...noOther
 }},...noOther
}};
// 24.10C/D: fixtures and reservations of numbered participation slots.
const fixtureRoot="root.child('campaignTurnFixturesV1').child($cid).child($turn)";
const roundNode=turnRoot+".child('rounds').child($turn)";
const fixtureOpen=member+" && "+v(meta,'status')+" == 'active' && "+turnMode+" && "+v(turnHead,'id')+" == $turn && !"+roundNode+".child('closed').exists()";
const futureRound=base=>base+".child('campaignTurnsV1').child($cid).child('rounds').child($turn)";
const futureOpen=base=>"!"+futureRound(base)+".child('closed').exists()";
closure.status['.write']+=" && (newData.val() != 'concluded' || !("+turnMode+") || "+oldTurnClosed+")";
const eligibleTurn=u=>active(u)+" && "+v(oldMember(u),'kind')+" == 'player' && "+v(c+".child('companies').child("+u+")",'state')+" == 'approved'";
const gameFuture="newData.parent().parent()";
const ga=v('newData','a'),gb=v('newData','b'),sa=v('newData','sa'),sb=v('newData','sb');
const freeTurn=v(roundNode,'pairing')+" == 'free'";
const randomTurn=v(roundNode,'pairing')+" == 'random'";
const adminFixture=v(actor,'admin')+" == true";
const offer=fixtureRoot+".child('offers').child("+ga+")";
const freeAccept=freeTurn+" && "+gb+" == auth.uid && "+v(offer,'to')+" == auth.uid && "+v(offer,'date')+" == "+v('newData','date')+" && !"+gameFuture+".child('offers').child("+ga+").exists()";
const slotPath=(base,u,n)=>base+".child('slots').child("+u+").child('s'+"+n+")";
const slotOK=(u,n)=>"!"+slotPath(fixtureRoot,u,n)+".exists() && "+slotPath(gameFuture,u,n)+".val() == $id";
const dateField=val(int(0,9007199254740991));
const turnSlot=val(int(1,20)+" && newData.val() <= "+v(roundNode,'battles'));
const slotGame="newData.parent().parent().parent().child('games').child(newData.val())";
const oldSlotGame=fixtureRoot+".child('games').child(newData.val())";
const linkGame='data.parent()';
const linkFutureRoot='newData'+'.parent()'.repeat(6);
const linkInvite=(base,k)=>base+".child('campaignOfficialInvitesV1').child($cid).child("+k+")";
const linkOldInvite=linkInvite('root','data.val()'),linkNewInvite=linkInvite(linkFutureRoot,'newData.val()');
const linkOldReservation=mkMatch(control,'data.val()');
const linkRetry="(!data.exists() || "+v(linkOldInvite,'state')+" == 'declined' || "+v(linkOldInvite,'state')+" == 'cancelled' || "+v(linkOldReservation,'state')+" == 'cancelled')";
const linkActor="("+v(linkGame,'a')+" == auth.uid || "+v(linkGame,'b')+" == auth.uid)";
const gameRoot="root.child('campaignTurnFixturesV1').child($cid).child($turn).child('games').child($id)";
const gameLedger=(base,g)=>base+".child('campaignResultLedgerV1').child($cid).child("+v(g,'link')+")";
const gameReservation=(base,g)=>base+".child('campaignOfficialControlV1').child($cid).child('matches').child("+v(g,'link')+")";
const gameMutable=(future,g)=>"!"+g+".child('decision').exists() && "+v(g,'b')+" != '' && (!"+g+".child('link').exists() || (!"+gameLedger('root',g)+".exists() && "+v(gameReservation('root',g),'state')+" != 'reserved'))";
const reasonField=val(str(1,240)+" && newData.val().matches(/.*[A-Za-z0-9].*/)");
const gameFutureRoot="newData"+".parent()".repeat(6);
const dateEvent="newData.parent().child('dateHistory').child(newData.parent().child('dateEvent').val())";
const oldEvent="data.parent().child('dateHistory').child(newData.parent().child('dateEvent').val())";
const dateWrite=fixtureOpen+" && "+adminFixture+" && "+futureOpen(gameFutureRoot)+" && data.exists() && newData.exists() && newData.val() != data.val() && "+gameMutable(gameFutureRoot,'data.parent()')+" && !newData.parent().child('link').exists() && !"+oldEvent+".exists() && "+v(dateEvent,'from')+" == data.val() && "+v(dateEvent,'to')+" == newData.val()";
const oldSlot=fixtureRoot+".child('games').child(data.val())";
const futureSlot="newData.parent().parent().parent().child('games').child(data.val())";
const slotFutureRoot="newData"+".parent()".repeat(6);
const slotRelease=fixtureOpen+" && "+adminFixture+" && data.exists() && !newData.exists() && "+futureRound(slotFutureRoot)+".child('closed').exists() && ("+v(oldSlot,'b')+" == '' || "+futureSlot+".child('decision').exists() || ("+oldSlot+".child('link').exists() && "+gameLedger('root',oldSlot)+".exists()))";
const linkValid=fixtureOpen+" && "+futureOpen(linkFutureRoot)+" && !"+linkGame+".child('decision').exists() && !newData.parent().child('decision').exists() && "+linkGame+".exists() && "+v(linkGame,'b')+" != '' && "+linkActor+" && "+linkRetry+" && newData.isString() && !"+linkInvite('root','newData.val()')+".exists() && "+v(linkNewInvite,'turnId')+" == $turn && "+v(linkNewInvite,'fixtureId')+" == $id";

rules.campaignTurnFixturesV1={$cid:{
 '.read':member+" && "+turnMode,
 $turn:{
  games:{$id:{
   '.write':fixtureOpen+" && !data.exists() && newData.exists() && !newData.child('link').exists() && !newData.child('decision').exists() && !newData.child('dateHistory').exists() && !newData.child('dateEvent').exists() && $id.matches(/^[a-f0-9]{32}$/) && ("+freeAccept+" || ("+adminFixture+" && !("+freeTurn+"))) && "+eligibleTurn(ga)+" && "+slotOK(ga,sa)+" && (("+gb+" == '' && "+randomTurn+" && "+sb+" == 0 && "+v('newData','date')+" == 0) || ("+gb+" != "+ga+" && "+gb+" != '' && "+sb+" >= 1 && "+eligibleTurn(gb)+" && "+slotOK(gb,sb)+"))",
   '.validate':fields('a','b','sa','sb','date','by','at')+" && (data.exists() || ("+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now))",
   a:val(str(1,128)+" && newData.val().matches(/^[A-Za-z0-9_-]+$/)"),b:val(str(0,128)+" && newData.val().matches(/^[A-Za-z0-9_-]*$/)"),sa:turnSlot,sb:val(int(0,20)+" && newData.val() <= "+v(roundNode,'battles')),
   date:{...dateField,'.write':dateWrite},
   dateEvent:{'.write':fixtureOpen+" && "+adminFixture+" && data.parent().exists() && newData.isString() && "+v('newData.parent()','date')+" != "+v('data.parent()','date'),'.validate':rankingId},
   dateHistory:{$op:{
    '.write':fixtureOpen+" && "+adminFixture+" && !data.exists() && newData.exists() && "+gameRoot+".exists() && "+v('newData.parent().parent()','dateEvent')+" == $op && "+v(gameRoot,'date')+" == "+v('newData','from')+" && "+v('newData.parent().parent()','date')+" == "+v('newData','to')+" && "+v('newData','from')+" != "+v('newData','to')+" && "+v('newData','link')+" == "+v(gameRoot,'link'),
    '.validate':fields('from','to','by','at','reason')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now && $op.matches(/^[a-f0-9]{32}$/)",
    from:dateField,to:dateField,by:val(true),at:val(true),reason:reasonField,link:val(str(36,290)),...noOther
   }},
   decision:{
    '.write':fixtureOpen+" && "+adminFixture+" && data.parent().exists() && !data.exists() && newData.exists() && "+gameMutable(gameFutureRoot,'data.parent()')+" && "+v('newData.parent()','link')+" == "+v('data.parent()','link')+" && "+v('newData.parent()','date')+" == "+v('data.parent()','date'),
    '.validate':fields('by','at','reason')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now",
    by:val(true),at:val(true),reason:reasonField,...noOther
   },
   link:{'.write':"("+linkValid+") || ("+fixtureOpen+" && "+adminFixture+" && data.exists() && !newData.exists() && "+v('newData.parent()','date')+" != "+v('data.parent()','date')+")",'.validate':str(36,290)},by:val(true),at:val(true),...noOther
  }},
  slots:{$uid:{$slot:{
   '.write':"("+fixtureOpen+" && !data.exists() && newData.isString() && !"+oldSlotGame+".exists() && "+slotGame+".exists() && (("+v(slotGame,'a')+" == $uid && $slot == 's'+"+v(slotGame,'sa')+") || ("+v(slotGame,'b')+" == $uid && $slot == 's'+"+v(slotGame,'sb')+")))"+" || ("+slotRelease+")",
   '.validate':rankingId
  }}},
  offers:{$uid:{
   '.write':fixtureOpen+" && "+futureOpen("newData"+".parent()".repeat(5))+" && "+freeTurn+" && ((auth.uid == $uid && (!newData.exists() || ("+eligibleTurn('$uid')+" && "+v('newData','to')+" != $uid && "+eligibleTurn(v('newData','to'))+"))) || (data.exists() && !newData.exists() && "+v('data','to')+" == auth.uid))",
   '.validate':fields('to','date','at')+" && "+v('newData','at')+" == now",
   to:val(str(1,128)+" && newData.val().matches(/^[A-Za-z0-9_-]+$/)"),date:dateField,at:val(true),...noOther
  }},...noOther
 }
}};
// 24.11CDE: immutable proposals, narrowly scoped decisions and atomic roster
// revision. Old and new snapshots are private; the public meta history never
// contains the full roster. The single head is an atomic authorization link.
const cloudNode=rules.campaignCloudV1.$cid;
const changes=(n,op)=>n+".child('meta/changes').child("+op+")";
const payload=(n,op)=>n+".child('changePayloads').child("+op+")";
const opTarget=v('newData','target'),opDelegate=v('newData','delegate');
const noLocks=(n,u)=>"!"+lock(control,u)+".exists() && !"+n+".parent().parent().child('campaignOfficialControlV1').child($cid).child('locks').child("+u+").exists()";
const eligibleChange=u=>active(u)+" && "+v(oldMember(u),'kind')+" == 'player' && "+v(oldCompany(u),'state')+" == 'approved'";
const changeKind=(node)=>"(("+v(node,'kind')+" == 'correction' && "+v(oldMember(v(node,'by')),'admin')+" == true) || ("+v(node,'kind')+" == 'replacement' && "+v(node,'by')+" == "+v(node,'target')+" && "+v(meta,'replacementAllowed')+" == true))";
const head=n=>v(n,"meta/changeHead");
const changed=(n,u)=>head(n)+" != "+head(c)+" && "+changes(n,head(n))+".child('decision/state').val() == 'approved' && "+v(changes(n,head(n)),'target')+" == "+u+" && !"+changes(c,head(n))+".child('decision').exists()";
const reasonRule=str(1,240)+" && newData.val().matches(/^.*[A-Za-z0-9].*$/)";
metaRecord.replacementAllowed={'.write':admin+" && "+editable+" && data.parent().exists() && newData.isBoolean()",'.validate':"newData.isBoolean() && data.parent().exists()"};
const metaNew='newData.parent().parent()',metaOld='data.parent().parent()';
metaRecord.changeHead={'.write':member+" && newData.isString() && "+changed(metaNew,v(changes(metaNew,'newData.val()'),'target')),'.validate':"data.parent().exists() && newData.val().matches(/^[a-f0-9]{32}$/)"};
const eventC='newData.parent().parent().parent()',eventOld='data.parent().parent().parent()';
const oldChangeEvent=changes(c,'$op'),newChangeEvent=changes(eventC,'$op');
const proposalGuard=member+" && "+editable+" && !data.exists() && newData.exists() && $op.matches(/^[a-f0-9]{32}$/) && "+v('newData','by')+" == auth.uid && "+eligibleChange(opTarget)+" && "+v('newData','rev')+" == "+v(oldCompany(opTarget),'revision')+" && "+changeKind('newData')+" && "+noLocks(eventC,opTarget)+" && ("+opDelegate+" == '' || ("+founder+" && "+opDelegate+" != auth.uid && "+opDelegate+" != "+opTarget+" && "+active(opDelegate)+" && "+v(oldMember(opDelegate),'kind')+" == 'player'))";
const decisionEvent='data.parent()',futureEvent='newData.parent()',decisionC='newData.parent().parent().parent().parent()',dTarget=v(decisionEvent,'target'),dBy=v(decisionEvent,'by'),dDelegate=v(decisionEvent,'delegate'),dPayload=payload(c,'$op');
const canDecide=member+" && "+editable+" && "+decisionEvent+".exists() && !data.exists() && newData.exists() && auth.uid != "+dTarget+" && ("+v(actor,'admin')+" == true || (auth.uid == "+dDelegate+" && !"+decisionEvent+".child('delegateRevoked').exists() && !"+futureEvent+".child('delegateRevoked').exists()))";
const futureCompany=company(decisionC,dTarget),futureRoster=decisionC+".child('rosters').child("+dTarget+")",futureMiddle=decisionC+".child('middle').child("+dTarget+")";
const sameSummary=['name','faction','rating','hasWanderer'].map(k=>v(futureCompany,'summary/'+k)+" == "+v(dPayload,'summary/'+k)).join(" && ");
const decisionApply=eligibleChange(dTarget)+" && "+v(m(decisionC,dTarget),"state")+" == 'active' && "+v(m(decisionC,dBy),"state")+" == 'active' && "+v(m(decisionC,"auth.uid"),"state")+" == 'active' && "+v(decisionC,"meta/status")+" == "+v(meta,"status")+" && "+active(dBy)+" && ("+v(decisionEvent,"kind")+" != 'correction' || "+v(m(decisionC,dBy),"admin")+" == true) && "+changeKind(decisionEvent)+" && "+v(oldCompany(dTarget),'revision')+" == "+v(decisionEvent,'rev')+" && "+noLocks(decisionC,dTarget)+" && "+head(decisionC)+" == $op && "+head(c)+" != $op && "+v(futureCompany,'revision')+" == "+v(decisionEvent,'rev')+" + 1 && "+v(futureCompany,'state')+" == 'approved' && "+v(futureCompany,'origin')+" == "+v(dPayload,'origin')+" && "+v(futureCompany,'reason')+" == '' && "+sameSummary+" && "+futureRoster+".val() == "+v(dPayload,'after')+" && "+futureMiddle+".val() == "+v(dPayload,'middle')+" && "+v(dPayload,'before')+" == "+c+".child('rosters').child("+dTarget+").val() && (("+v(decisionEvent,'kind')+" == 'replacement' && "+decisionC+".child('meta/identities').child("+dTarget+").val() == $op) || ("+v(decisionEvent,'kind')+" == 'correction' && "+decisionC+".child('meta/identities').child("+dTarget+").val() == "+c+".child('meta/identities').child("+dTarget+").val()))";
metaRecord.changes={$op:{'.write':proposalGuard,'.validate':fields('by','target','kind','rev','delegate','reason','at')+" && (data.exists() || ("+eventOld+".exists() && "+payload(eventC,'$op')+".exists() && !newData.child('decision').exists() && !newData.child('delegateRevoked').exists() && "+v('newData','at')+" == now))",
 by:val(str(1,128)),target:val(str(1,128)+" && newData.val().matches(/^[A-Za-z0-9_-]{1,128}$/)"),kind:val(enumOf('correction','replacement')),rev:val(int(1,2147483646)),delegate:val(str(0,128)+" && newData.val().matches(/^[A-Za-z0-9_-]*$/)"),reason:val(reasonRule),at:val(int(1,9007199254740991)),
 decision:{'.write':canDecide,".validate":fields('by','at','state','reason')+" && "+v('newData','by')+" == auth.uid && "+v('newData','at')+" == now && ("+v('newData','state')+" == 'rejected' || ("+v('newData','state')+" == 'approved' && "+decisionApply+"))",by:val(true),at:val(true),state:val(enumOf('approved','rejected')),reason:val(reasonRule),...noOther},
 delegateRevoked:{'.write':founder+" && "+editable+" && data.parent().exists() && !data.exists() && !data.parent().child('decision').exists() && "+v('data.parent()','delegate')+" != '' && newData.val() == now",'.validate':"newData.isNumber()"},...noOther}};
const payloadC='newData.parent().parent()',payloadEvent=changes(payloadC,'$op'),oldTarget=v(payloadEvent,'target');
cloudNode.changePayloads={$op:{'.read':member+" && ("+v(actor,'admin')+" == true || "+v(oldChangeEvent,'target')+" == auth.uid || ("+v(oldChangeEvent,'delegate')+" == auth.uid && !"+oldChangeEvent+".child('delegateRevoked').exists() && !"+oldChangeEvent+".child('decision').exists()))",'.write':member+" && !data.exists() && newData.exists() && !"+oldChangeEvent+".exists() && "+v(payloadEvent,'by')+" == auth.uid",'.validate':fields('before','after','middle','origin','summary')+" && !data.exists() && "+payloadC+".child('meta/changes').child($op).exists() && "+v('newData','before')+" == "+c+".child('rosters').child("+oldTarget+").val() && "+v('newData','after')+" != "+v('newData','before')+" && (("+v(payloadEvent,'kind')+" == 'correction' && "+v('newData','origin')+" == "+v(oldCompany(oldTarget),'origin')+" && "+v('newData','summary/faction')+" == "+v(oldCompany(oldTarget),'summary/faction')+") || ("+v(payloadEvent,'kind')+" == 'replacement' && ("+v(meta,'companies')+" == 'both' || "+v(meta,'companies')+" == "+v('newData','origin')+")))",
 before:val(str(2,262144)),after:val(str(2,262144)),middle:val(str(2,65536)),origin:val(enumOf('new','existing')),summary:companyRule.summary,...noOther}};
const identityC='newData.parent().parent().parent()';
metaRecord.identities={$uid:{'.write':member+" && "+changed(identityC,'$uid')+" && "+v(changes(identityC,head(identityC)),'kind')+" == 'replacement' && newData.val() == "+head(identityC),'.validate':"newData.isString() && newData.val().matches(/^[a-f0-9]{32}$/) && "+meta+".exists() && "+changed(identityC,'$uid')+" && "+v(changes(identityC,head(identityC)),'kind')+" == 'replacement' && newData.val() == "+head(identityC)}};
// Every administrative roster write needs a fresh approved decision. All
// three nodes are cross-checked by that decision's validation.
for(const k of ['companies','rosters','middle']){
 const node=cloudNode[k].$uid;
 node['.write']="("+node['.write']+") || (newData.exists() && "+member+" && "+changed(rootFromMember,'$uid')+")";
}
// A new campaign cannot inject administrative history or snapshots.
cloudNode['.write']+=" && !newData.child('changePayloads').exists() && !newData.child('meta/changes').exists() && !newData.child('meta/changeHead').exists() && !newData.child('meta/identities').exists()";
// Identity is public (only random operation ID). Old companies, ledger
// entries and adjustments have implicit identity equal to participant UID.
const identity=u=>meta+".child('identities').child("+u+")";
const identityMatch=(n,k,u)=>"((!"+identity(u)+".exists() && (!"+n+".child('"+k+"').exists() || "+v(n,k)+" == "+u+")) || ("+identity(u)+".exists() && "+v(n,k)+" == "+identity(u)+".val()))";
const ledgerRule=rules.campaignResultLedgerV1.$cid.$from.$to.$id;
ledgerRule['.validate']+=" && "+identityMatch('newData','fromCompany','$from')+" && "+identityMatch('newData','toCompany','$to');
ledgerRule.fromCompany=val(str(1,128));ledgerRule.toCompany=val(str(1,128));
const adj=rules.campaignRankingAdjustmentsV1.$cid.$op;
adj['.validate']=adj['.validate'].replace(v('newData','companyId')+" == "+v('newData','player'),"(data.exists() || "+identityMatch('newData','companyId',v('newData','player'))+")");
// A pending old-company points proposal may be refused, but not approved
// against the new identity. No stale adjustment can leak across replacement.
adj.decision['.validate']+=" && ("+v('newData','state')+" == 'rejected' || "+identityMatch('newData.parent()','companyId',v('newData.parent()','player'))+")";

// Join consecutive literal child paths. RTDB child('a/b') is equivalent
// to child('a').child('b'); do not touch variables, operators or quoted values.
const literalPath=/\.child\('([A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*)'\)\.child\('([A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*)'\)/g;
function shorten(expression){
 let old;
 do{old=expression;expression=expression.replace(literalPath,(_,a,b)=>".child('"+a+"/"+b+"')");}while(expression!==old);
 return expression;
}
const compact=expression=>expression.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|[ \t\r\n]+/g,(raw,literal)=>literal||'');
const compactPaths=(node,path=[])=>Object.fromEntries(Object.entries(node).map(([k,v])=>[k,typeof v==='string'&&['.read','.write','.validate'].includes(k)?compactAuthPath(compactCampaignPaths(compactRelative(compactBoolean(checkedCompactCampaignPaths(compact(shorten(v)))),path))):v&&typeof v==='object'?compactPaths(v,[...path,k]):v]));
import {compactRemoteWildcards,expandRemoteWildcards} from './remote-rule-compaction.mjs';
const full={rules:compactPaths(rules)},short=compactRemoteWildcards(full);
if(JSON.stringify(expandRemoteWildcards(short))!==JSON.stringify(full))throw Error('Cloud wildcard rename not reversible');
fs.writeFileSync('tests/campaign/cloud.rules.json',JSON.stringify(short)+'\n');
