import test from 'node:test';
import assert from 'node:assert/strict';
import { createCreditHandlers } from '../lib/credits/server.ts';
import { quoteCredits, BASELINE_COST_MICROUSD } from '../lib/credits/pricing.ts';
import { CreditError } from '../lib/credits/types.ts';
import { resolveCreditMember } from '../lib/credits/member.ts';

const MEMBER='11111111-1111-4111-8111-111111111111',OWNER='22222222-2222-4222-8222-222222222222',REQUEST='33333333-3333-4333-8333-333333333333';
function fixture({user={id:OWNER},owner={id:OWNER},error=null}={}){
 const calls=[];
 const store={async readWallet(id){calls.push(['wallet',id]);return {availableCredits:0,reservedCredits:0,recentTransactions:[]};},async findMember(q){calls.push(['member',q]);return [];},async grant(...args){calls.push(['grant',...args]);if(error)throw error;return {grant:{id:REQUEST},wallet:{availableCredits:100,reservedCredits:0},replayed:false};}};
 return {api:createCreditHandlers({user:async()=>user,owner:async()=>owner,pricingEnabled:false,siteUrl:'https://bottopia.studio',guard:async()=>null,store}),calls};
}
const body=()=>({userId:MEMBER,credits:100,reason:'테스트 지급',requestId:REQUEST});
const req=(b=body(),origin='https://bottopia.studio')=>new Request('https://bottopia.studio/api/admin/credits/grants',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(b)});

test('a new authenticated member gets a profile before wallet access; failed initialization is unavailable',async()=>{
 const user={id:MEMBER};const ensured=[];
 assert.equal(await resolveCreditMember(async()=>user,async u=>{ensured.push(u.id);return true;}),user);
 assert.deepEqual(ensured,[MEMBER]);
 await assert.rejects(resolveCreditMember(async()=>user,async()=>false),e=>e.code==='member_unavailable'&&e.status===503);
 let anonymousEnsured=false;assert.equal(await resolveCreditMember(async()=>null,async()=>{anonymousEnsured=true;return true;}),null);assert.equal(anonymousEnsured,false);
});

test('anonymous wallet and grants require authentication without reading credit storage',async()=>{
 const {api,calls}=fixture({user:null,owner:null});assert.equal((await api.wallet(new Request('https://bottopia.studio/api/credits'))).status,401);assert.equal((await api.grant(req())).status,401);assert.deepEqual(calls,[]);
});
test('ordinary members can read only their own wallet, never choose a target from query parameters',async()=>{
 const {api,calls}=fixture({user:{id:MEMBER},owner:null});const r=await api.wallet(new Request('https://bottopia.studio/api/credits?userId='+OWNER));const d=await r.json();assert.equal(d.userId,MEMBER);assert.equal(d.canManageCredits,false);assert.deepEqual(calls,[['wallet',MEMBER]]);assert.equal(r.headers.get('Cache-Control'),'private, no-store');assert.equal(r.headers.get('Vary'),'Cookie');
});
test('member and mismatched operator sessions cannot look up recipients or grant',async()=>{
 for(const owner of [null,{id:OWNER}]){const {api,calls}=fixture({user:{id:MEMBER},owner});assert.equal((await api.members(new Request('https://bottopia.studio/api/admin/credits/members?query=member'))).status,403);assert.equal((await api.grant(req())).status,403);assert.deepEqual(calls,[]);}
});
test('grant rejects cross-site and missing-origin mutations before credit storage',async()=>{
 const {api,calls}=fixture();assert.equal((await api.grant(req(body(),'https://attacker.example'))).status,403);const missing=new Request('https://bottopia.studio/api/admin/credits/grants',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body())});assert.equal((await api.grant(missing)).status,403);assert.deepEqual(calls,[]);
});
test('grant validates integer bounds, recipient, reason, request id and forbids client actor fields',async()=>{
 const cases=[{credits:0},{credits:-1},{credits:1.5},{credits:1000001},{userId:'bad'},{reason:' '},{reason:'x'.repeat(201)},{requestId:'bad'},{actorId:MEMBER}];
 for(const patch of cases){const {api,calls}=fixture();assert.equal((await api.grant(req({...body(),...patch}))).status,400);assert.deepEqual(calls,[]);}
});
test('operator grant passes server actor and stable request id; failures preserve an actionable error',async()=>{
 const {api,calls}=fixture();assert.equal((await api.grant(req())).status,200);assert.deepEqual(calls,[['grant',OWNER,MEMBER,100,REQUEST,'테스트 지급']]);
 const failed=fixture({error:new CreditError('idempotency_conflict',409,'충돌')});assert.equal((await failed.api.grant(req())).status,409);
});
test('operator exact member lookup normalizes handle and rejects wildcards',async()=>{
 const {api,calls}=fixture();assert.equal((await api.members(new Request('https://bottopia.studio/api/admin/credits/members?query=@Some.Member'))).status,200);assert.deepEqual(calls,[['member','some.member']]);assert.equal((await api.members(new Request('https://bottopia.studio/api/admin/credits/members?query=%25'))).status,400);
});

const generation=(patch={})=>({operationId:REQUEST,modelId:'seedance-2-5',prompt:'scene',aspectRatio:'16:9',resolution:'720p',durationSeconds:30,generateAudio:true,references:[],...patch});
test('credit normalization is 100 for the 720p30 baseline and 50 for 15s, not $1 per100',()=>{
 assert.equal(BASELINE_COST_MICROUSD,6591000);assert.equal(quoteCredits(generation(),'sume',true).credits,100);assert.equal(quoteCredits(generation({durationSeconds:15}),'sume',true).credits,50);
});
test('image prices round up to positive whole credits using a fixed price version',()=>{
 const p=quoteCredits(generation({modelId:'seedream-5-pro',resolution:'2K'}),'sume',true);assert.equal(p.credits,2);assert.equal(p.estimatedCostMicrousd,85500);
 assert.equal(quoteCredits(generation({modelId:'seedream-5-5',resolution:'2K'}),'sume',true).credits,1);assert.equal(quoteCredits(generation({modelId:'nano-banana-2-1',resolution:'4K'}),'sume',true).credits,2);assert.match(p.priceVersion,/2026-12-01/);
});
test('disabled pricing, unsupported provider and unpriced reference combinations fail closed',()=>{
 assert.throws(()=>quoteCredits(generation(),'sume',false),e=>e.code==='pricing_not_ready');assert.throws(()=>quoteCredits(generation(),'kie',true),e=>e.code==='pricing_not_ready');
 assert.throws(()=>quoteCredits(generation({modelId:'seedream-5-5',resolution:'2K',references:[{kind:'image',assetKey:'test'}]}),'sume',true),e=>e.code==='quote_unavailable');
 assert.throws(()=>quoteCredits(generation({references:[{kind:'video',assetKey:'test',durationSeconds:5}]}),'sume',true),e=>e.code==='quote_unavailable');
});
