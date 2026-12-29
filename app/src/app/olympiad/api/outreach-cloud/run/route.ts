import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {simpleParser} from 'mailparser';
import {pilotConfiguration} from '../../../pilot/server';
import {workerAuthorized,workerKey,unseal} from '../../../cloud-outreach/secret';
import {mailbox,transport} from '../../../cloud-outreach/mailbox';
import {syncGmailDrafts} from '../../../cloud-outreach/drafts';
import {prepareInterestedReply} from '../../../cloud-outreach/interest';
import {answerClubReplies} from '../../../cloud-outreach/club';
import {refreshUsage} from '../../../cloud-outreach/usage';
import {deliverNotification} from '../../../cloud-outreach/notifications';
import {htmlText,classifyReply,complaintReply,gmailHex,replyText,sender,recordableMail,prospectMatcher,recapCc,isMailboxDraft,teammate,needsReply,replyAlert} from '../../../cloud-outreach/model';
import {deliverSenderAlert,safetyCall} from '../../../cloud-outreach/safety';
import {abuseNoticeQuery,ownDomain} from '../../../cloud-outreach/safety-model';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=180;
type Prospect={id:string;company:string;email:string;thread:string|null;first_sent:string};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(request:Request){
 // Optional draft work stops here so the run finishes and reply alerts still go out before the 180 second limit.
 const deadline=Date.now()+120000;
 try{if(!workerAuthorized(request))return reply({error:'Unauthorized'},401);}catch{return reply({error:'Worker not configured'},503);}
 const cfg=pilotConfiguration();if(!cfg.configured)return reply({error:'Worker not configured'},503);
 const db=createClient(cfg.url,cfg.key,{auth:{persistSession:false,autoRefreshToken:false}});
 const call=async(action:string,data:Record<string,unknown>={})=>{const r=await db.rpc('organizer_cloud_worker',{p_key:workerKey(),p_action:action,p_data:data});if(r.error)throw Error('Cloud ledger operation failed');return r.data;};
 await refreshUsage(db).catch(()=>{});
 await deliverNotification(db).catch(()=>{});
 await deliverSenderAlert(db).catch(()=>{});
 const safety=safetyCall(db);
 let claimed=false,notificationStarted=false,client:ReturnType<typeof mailbox>|undefined;
 try{
  const state=await call('claim');if(state.skip)return reply({skipped:true});claimed=true;
  const pass=unseal(state.credential);const prospects:Prospect[]=state.prospects;const seen=new Set<string>(state.seen);const match=prospectMatcher(prospects);const since=new Date(state.since);const checked=new Date().toISOString();
  client=mailbox(pass);await client.connect();const folders=await client.list();const paths=[...new Set(folders.filter(f=>f.specialUse==='\\All'||f.specialUse==='\\Junk').map(f=>f.path))];
  if(!paths.length)throw Error('Required Gmail mailbox folders not found');
  const alerts:string[]=[],replies:string[]=[];let inserted=0;let complete=true;
  for(const path of paths){const lock=await client.getMailboxLock(path,{readOnly:true});try{
   // Read the recent window once and match in memory. Searching per company timed out as the list grew.
   const found=await client.search({since},{uid:true});const ids=Array.isArray(found)?found:[];
   if(ids.length>5000){complete=false;throw Error('Mailbox backlog needs review');}
   for(let i=0;i<ids.length;i+=500){
    const metadata=await client.fetchAll(ids.slice(i,i+500),{uid:true,envelope:true,internalDate:true,emailId:true,threadId:true,flags:true,labels:true},{uid:true});
    for(const m of metadata){
     if(!m.emailId||!m.threadId)continue;
     const mid=gmailHex(m.emailId),tid=gmailHex(m.threadId);if(seen.has(mid))continue;
     const from=m.envelope?.from?.map(a=>a.address?.toLowerCase()).filter(Boolean)||[];
     // Brian's replies arrive in Sean's inbox without a Sent label, so only Sean's own mail needs one.
     const colleague=teammate(from),outbound=colleague||from.includes(sender);
     if(!recordableMail(outbound&&!colleague,m.flags,m.labels))continue;
     const to=m.envelope?.to?.map(a=>a.address?.toLowerCase()).filter(Boolean)||[];
     const p=match(tid,(outbound?to:from) as string[]);if(!p)continue;
     const body=await client.fetchOne(m.uid,{source:{maxLength:100000}},{uid:true});if(!body||!body.source)throw Error('Unable to read a matched reply');
     const parsed=await simpleParser(body.source,{skipHtmlToText:true,skipTextToHtml:true});
     const text=replyText(parsed.text||htmlText(String(parsed.html||'')));const subject=parsed.subject||'';const auto=String(parsed.headers.get('auto-submitted')||'no')!=='no';
     // A colleague's out-of-office reply is not a message to the company and must not stop its follow-up.
     if(colleague&&(auto||classifyReply(subject,'')==='out_of_office')){seen.add(mid);continue;}
     const complaint=!outbound&&!auto&&complaintReply(subject,text);
     // A spam complaint is a sticky opt-out and pauses all sending. Record the pause first so it is never lost.
     if(complaint)await safety('notice',{kind:'complaint',message_id:mid,detail:`${p.company}: ${subject}`.slice(0,300)});
     const kind=complaint?'opted_out':classifyReply(subject,text,auto);const occurred=new Date(m.internalDate||parsed.date||Date.now()).toISOString();
     const result=await call('message',{message_id:mid,thread_id:tid,prospect_id:p.id,outbound,kind,occurred_at:occurred,subject,body:text});seen.add(mid);
     if(result.inserted)inserted++;if(result.alert)alerts.push(`${p.company}\n${text.slice(0,1000)}\nReview draft / conversation: https://mail.google.com/mail/u/?authuser=scaldwell%40saguaros.com#all/${tid}\nNext step: review the unsent response, then arrange a short call if appropriate. No call is booked.\nCompany brief and next step: https://chairman.scottsdaleolympiad.com/#prospect-tracker\nFind: ${p.company}`);
     // A reply we can't sort, like "How about Monday?", still needs an answer, so it is alerted too.
     else if(needsReply(result,outbound,kind))replies.push(`${p.company}\n${text.slice(0,1000)}\nConversation: https://mail.google.com/mail/u/?authuser=scaldwell%40saguaros.com#all/${tid}`);
    }
   }
   // Provider abuse reports and spam complaints may not come from a tracked address.
   // Our own domain is skipped, so a reply to one of our alerts never starts a new pause.
   const notices=await client.search({since,gmraw:abuseNoticeQuery},{uid:true});
   if(Array.isArray(notices)&&notices.length){
    for(const n of await client.fetchAll(notices.slice(-20),{uid:true,envelope:true,emailId:true,flags:true,labels:true},{uid:true})){
     if(!n.emailId||isMailboxDraft(n)||(n.envelope?.from||[]).some(a=>a.address?.toLowerCase().endsWith(ownDomain)))continue;
     await safety('notice',{kind:'abuse_notice',message_id:gmailHex(n.emailId),detail:String(n.envelope?.subject||'Abuse notice').slice(0,300)});
    }
   }
  }finally{lock.release();}}

  await call('complete',complete?{checked_at:checked}:{error:'Mailbox backlog needs review'});
  client.close();client=undefined;
  const drafts=await syncGmailDrafts(db,5,deadline).then(x=>({...x,error:false})).catch(()=>({error:true}));
  let interested:unknown;for(let i=0;i<Math.max(1,Math.min(alerts.length,5))&&Date.now()<deadline;i++)interested=await prepareInterestedReply(db).catch(()=>({error:true}));
  if(alerts.length||replies.length){notificationStarted=true;await transport(pass).sendMail({from:`Sean Caldwell <${sender}>`,to:sender,cc:recapCc,...replyAlert(alerts,replies)});}
  const club=await answerClubReplies(db,deadline).catch(()=>({error:true}));
  return reply({checked:true,recorded:inserted,interest_alerts:alerts.length,reply_alerts:replies.length,drafts,interested,club});
 }catch{
  if(claimed)await call('complete',{error:notificationStarted?'Notification delivery uncertain. Review new interested replies in the tracker before resending an alert.':'Cloud reply check failed. Verify mailbox access and retry.'}).catch(()=>{});
  return reply({error:'Cloud reply check failed. Review the chairman monitor status.'},503);
 }finally{client?.close();}
}
