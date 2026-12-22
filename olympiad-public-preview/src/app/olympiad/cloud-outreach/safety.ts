import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import {workerKey,unseal} from './secret';
import {transport} from './mailbox';
import {arizonaHoliday,arizonaWeekend,recapCc,sender} from './model';
import {notInstalled,alertRecipient,senderAlertCopy} from './safety-model';
export function safetyCall(db:SupabaseClient){return async(action:string,data:Record<string,unknown>={})=>{const r=await db.rpc('organizer_safety_worker',{p_key:workerKey(),p_action:action,p_data:data});
 // Until the safeguards database script has been run there is nothing to record. Outreach carries on as before.
 if(r.error&&notInstalled(r.error)){console.warn('OUTREACH_SAFETY_NOT_INSTALLED',JSON.stringify({action}));return {skip:true};}
 if(r.error)throw Error('Safety ledger unavailable');return r.data;
};}
// Called by the reply monitor and the sender every run. The database decides whether an
// alert is due (08:00-18:30 Arizona, sender stopped, none in the last hour) and records it first.
export async function deliverSenderAlert(db:SupabaseClient){
 if(arizonaWeekend()||arizonaHoliday())return {skipped:true};
 const call=safetyCall(db);
 const a=await call('alert_claim');if(a.skip)return {skipped:true};
 const copy=senderAlertCopy(a);let state='uncertain';
 try{const receipt=await transport(unseal(a.credential)).sendMail({from:`Olympiad Sender <${sender}>`,to:alertRecipient,cc:recapCc,messageId:a.message_id,...copy});if(receipt.accepted?.some((v:unknown)=>String(v).toLowerCase()===alertRecipient))state='sent';}
 finally{await call('alert_complete',{id:a.id,state}).catch(()=>{});}
 return {alerted:state==='sent'};
}
