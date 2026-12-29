import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import {workerKey,unseal} from './secret';
import {postalAddress} from './copy';
import {qualifyApollo,type ApolloPerson} from './apollo-model';
import {apolloUsage} from './usage';
export async function apolloRequest(key:string,path:string,body?:unknown){
 const r=await fetch('https://api.apollo.io/api/v1/'+path,{method:body===undefined?'GET':'POST',headers:{'x-api-key':key,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error('Apollo access failed ('+r.status+'). Check key permissions and existing credits.');return r.json();
}
export async function apolloBalance(key:string){
 const r=await apolloRequest(key,'users/api_profile?include_credit_usage=true');
 const p=r.user||r;
 if(p.email?.toLowerCase()!=='scaldwell@saguaros.com'||typeof p.num_credits_remaining!=='number'||!Number.isFinite(p.num_credits_remaining)||p.num_credits_remaining<0)throw Error('Saguaros account and remaining credits could not be verified.');
 return p.num_credits_remaining as number;
}
const place=(city:string)=>city+', Arizona, US';
const newCities=['Gilbert','Glendale','Peoria','Surprise','Goodyear','Avondale','Paradise Valley','Queen Creek','Fountain Hills'].map(place);
const valley=[...['Phoenix','Scottsdale','Tempe','Mesa','Chandler'].map(place),...newCities];
// The first search (owners, founders, presidents and HR leaders in five cities) ran out of new companies on Dec 29, 2026.
// These two take turns, one page each, so neither waits for the other to run out.
const searches=[
 {person_locations:valley,person_titles:['ceo','chief executive officer','managing partner','principal','managing director']},
 {person_locations:newCities,person_titles:['owner','founder','president','human resources director','people operations director']},
];
export const apolloSearch=(page:number)=>({...searches[(page-1)%searches.length],include_similar_titles:false,organization_locations:['Arizona, US'],organization_num_employees_ranges:['11,50','51,200','201,500'],contact_email_status:['verified'],page:Math.ceil(page/searches.length),per_page:100});
// Names the step and the database code (57014 is a time limit) so a failure can be traced. Row data and the key are never included.
function researchError(action:string,e:{code?:string;message?:string}){
 const code=e.code||'no code';console.error('OUTREACH_RESEARCH_DB',action,code,(e.message||'').slice(0,200));
 return Error(`Apollo research ledger unavailable (step ${action}, ${code==='57014'?'database time limit':code})`);
}
export function apolloCall(db:SupabaseClient){return async(action:string,data:Record<string,unknown>={})=>{const r=await db.rpc('organizer_apollo_worker',{p_key:workerKey(),p_action:action,p_data:data});if(r.error)throw researchError(action,r.error);return r.data;};}
export async function runApolloResearch(db:SupabaseClient){
 const call=apolloCall(db),state=await call('begin');if(state.skip){console.info('OUTREACH_RESEARCH_SKIP');return {skipped:true};}
 let batchId:string|undefined;
 const base={lease_id:state.lease_id};
 try{
  const address=postalAddress(process.env.OUTREACH_POSTAL_ADDRESS),key=unseal(state.credential);
  // The cycle start (a free reporting call) lets the research budget reset with Apollo's monthly credits.
  const remaining=await apolloBalance(key);const cycle_start=await Promise.resolve().then(()=>apolloUsage(key)).then(u=>u.cycle_start).catch(()=>null);
  await call('balance',{...base,remaining,...(cycle_start?{cycle_start}:{})});
  let batch=await call('reserve',base);
  if(batch.empty){const results=await apolloRequest(key,'mixed_people/api_search',apolloSearch(state.page));if(!Array.isArray(results.people))throw Error('Apollo search response unavailable');await call('search_results',{...base,people:results.people});batch=await call('reserve',base);}
  if(!batch.ids){await call('finish',base);return {skipped:true};}
  batchId=batch.batch_id;const ids:string[]=batch.ids;
  // No automatic retry. A timeout leaves the durable reservation uncertain.
  const response=await apolloRequest(key,'people/bulk_match?reveal_personal_emails=false&reveal_phone_number=false&run_waterfall_email=false&run_waterfall_phone=false',{details:ids.map(id=>({id}))});
  if(!Array.isArray(response.matches)||typeof response.credits_consumed!=='number'||!Number.isFinite(response.credits_consumed)||response.credits_consumed<0||response.credits_consumed>ids.length)throw Error('Paid lookup receipt needs review; no retry was made.');
  const results=ids.map(id=>qualifyApollo(id,(response.matches as ApolloPerson[]).find(p=>p?.id===id)||null,address));
  await call('complete',{...base,batch_id:batchId,credits:response.credits_consumed,results});
  const after=await apolloBalance(key).catch(()=>null);if(after!==null)await call('balance',{...base,remaining:after});
  await call('finish',base);return {researched:ids.length,qualified:results.filter(r=>r.qualified).length,credits:response.credits_consumed};
 }catch(e){await call('error',{...base,...(batchId?{batch_id:batchId}:{}),error:e instanceof Error?e.message:'Research stopped for review'}).catch(()=>{});return {error:true};}
}
