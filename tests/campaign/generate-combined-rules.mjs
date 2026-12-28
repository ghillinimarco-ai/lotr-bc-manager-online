// Test-only candidate: campaign paths plus stable account and connection paths.
// Ordinary rooms have their own production-rule regressions; omit them here to stay within RTDB limits.
// Keep the original production rules unmodified. Compact test-copy expressions
// without touching quoted strings or regex literals.
import fs from 'node:fs';
const production=JSON.parse(fs.readFileSync('database.rules.json','utf8')).rules;
const cloud=JSON.parse(fs.readFileSync('tests/campaign/cloud.rules.json','utf8')).rules;
const compact=expression=>expression.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|[ \t\r\n]+/g,(raw,literal)=>literal||'');
const map=value=>typeof value==='string'?compact(value):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,map(v)])):value;
const combined=map({".read":false,".write":false,accountBackups:production.accountBackups,connectionChecks:production.connectionChecks});
for(const key of ['campaignCloudV1','campaignIndexV1','campaignFriendlySessionsV1','campaignFriendlyRoomsV1','campaignOfficialInvitesV1','campaignOfficialControlV1','campaignRankingV1','campaignResultLedgerV1','campaignRankingAdjustmentsV1','campaignNarrativesV1','campaignNotificationReadV1','campaignScenarioCatalogueV1','campaignScenarioProposalsV1','campaignTurnsV1','campaignTurnFixturesV1']){
 if(Object.hasOwn(production,key)||!cloud[key])throw Error('Collisione o percorso mancante: '+key);
 combined[key]=map(cloud[key]);
}
const content=JSON.stringify({rules:combined})+'\n';
console.log('Combined rules bytes:',Buffer.byteLength(content));
if(Buffer.byteLength(content)>256*1024)throw Error('Combined rules exceed 256 KiB');
fs.writeFileSync('tests/campaign/combined.rules.json',content);
