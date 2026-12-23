import 'server-only';
import nodemailer from 'nodemailer';
import {simpleParser} from 'mailparser';
import type {SupabaseClient} from '@supabase/supabase-js';
import {mailbox,transport} from './mailbox';
import {workerKey,unseal} from './secret';
import {notInstalled} from './safety-model';
import {gmailHex,htmlText,replyText,sender} from './model';
import {automatic,classifyClub,clubCopy,clubHours,clubSubject,clubTurn} from './club-model';
type State={skip?:boolean;mode:'draft'|'auto';credential:string;since:string;members:string[]};
type Guide={missing?:boolean;name:string;pdf:string;png:string};
// Answers club members who reply to Sean's personal check-in. One reply per member, ever: the ledger row is
// written before anything is sent, and an uncertain send is never repeated.
export async function answerClubReplies(db:SupabaseClient,deadline:number,now=new Date()){
 const call=async(action:string,data:Record<string,unknown>={})=>{const r=await db.rpc('organizer_club_worker',{p_key:workerKey(),p_action:action,p_data:data});
  if(r.error&&notInstalled(r.error))return {skip:true};if(r.error)throw Error('Club ledger unavailable');return r.data;};
 // Club replies go out every day, holidays included (Sean, 2026-12-23). Company outreach still skips holidays.
 if(!clubHours(now))return {skipped:true};
 const state=await call('start') as State;if(state.skip)return {skipped:true};
 const members=new Set(state.members),pass=unseal(state.credential),client=mailbox(pass);let sent=0,drafted=0;
 try{
  await client.connect();const folders=await client.list(),all=folders.find(f=>f.specialUse==='\\All')?.path,drafts=folders.find(f=>f.specialUse==='\\Drafts')?.path;
  if(!all||!drafts)throw Error('Folders unavailable');
  const lock=await client.getMailboxLock(all,{readOnly:true});
  const ready:{member:string;thread:string;message:string;kind:ReturnType<typeof classifyClub>;subject:string;parents:string[]}[]=[];
  try{
   const found=await client.search({since:new Date(state.since),from:'saguaros.com',subject:'Olympiad'},{uid:true});
   const mail=Array.isArray(found)&&found.length?await client.fetchAll(found,{uid:true,envelope:true,threadId:true},{uid:true}):[];
   const threads=new Map<string,string>();
   for(const m of mail){const from=m.envelope?.from?.[0]?.address?.toLowerCase()||'';if(m.threadId&&members.has(from)&&clubSubject(m.envelope?.subject))threads.set(m.threadId,from);}
   for(const [thread,member] of threads){
    if(Date.now()>deadline||ready.length>=3)break;
    const ids=await client.search({threadId:thread},{uid:true});if(!Array.isArray(ids)||!ids.length)continue;
    const parts=(await client.fetchAll(ids,{uid:true,envelope:true,internalDate:true,emailId:true,flags:true,labels:true},{uid:true}))
     .map(m=>({m,from:m.envelope?.from?.[0]?.address?.toLowerCase()||'',at:+new Date(m.internalDate||0),draft:!!(m.flags?.has('\\Draft')||m.labels?.has('\\Draft'))}))
     .map(x=>({...x,outbound:x.from===sender})).sort((a,b)=>a.at-b.at);
    // An out-of-office message is not an answer from the member.
    const bodies:string[]=[],kept:typeof parts=[],parents:string[]=[];let group=false,subject='';
    for(const x of parts){
     if(x.draft||x.outbound){kept.push(x);continue;}
     const raw=await client.fetchOne(x.m.uid,{source:{maxLength:100000}},{uid:true});if(!raw||!raw.source)throw Error('Reply unavailable');
     const p=await simpleParser(raw.source,{skipHtmlToText:true,skipTextToHtml:true});
     if(String(p.headers.get('auto-submitted')||'no')!=='no')continue;
     kept.push(x);bodies.push(replyText(p.text||htmlText(String(p.html||''))));subject=p.subject||subject;
     if(p.messageId&&!/[\r\n]/.test(p.messageId))parents.push(p.messageId);
     if(x.from!==member||(x.m.envelope?.cc?.length||0)>0||(x.m.envelope?.to?.length||0)>1)group=true;
    }
    const turn=clubTurn(kept,member,+now);
    if(turn==='answered'){await call('answered',{email:member});continue;}
    if(turn!=='answer'||!parents.length)continue;
    const last=[...kept].reverse().find(x=>x.from===member);if(!last?.m.emailId)continue;
    // Each message is judged alone, so a question in one is never hidden by a yes in another.
    const kinds=bodies.map(classifyClub),clear=kinds.every(automatic);
    const kind=kinds.includes('ignore')?'ignore':group?'review':clear?(kinds.includes('yes')?'yes':'later'):kinds.length===1?kinds[0]:'review';
    ready.push({member,thread:gmailHex(thread),message:gmailHex(last.m.emailId),kind,subject,parents});
   }
  }finally{lock.release();}
  for(const r of ready){
   if(Date.now()>deadline)break;
   if(r.kind==='ignore'){await call('answered',{email:r.member});continue;}
   const guide=await call('guide',{email:r.member}) as Guide;if(guide.missing)throw Error('Club one-pager missing');
   const send=state.mode==='auto'&&automatic(r.kind);
   const claim=await call('claim',{email:r.member,thread_id:r.thread,message_id:r.message,kind:r.kind,action:send?'send':'draft'});if(claim.skip)continue;
   const file=guide.name.replace(/[^A-Za-z]+/g,'-');let outcome='uncertain';
   try{
    const message={from:`Sean Caldwell <${sender}>`,to:r.member,subject:/^re:/i.test(r.subject)?r.subject:`Re: ${r.subject}`,text:clubCopy(r.kind),inReplyTo:r.parents.at(-1),references:r.parents,messageId:`<olympiad-club-${claim.id}@saguaros.com>`,
     attachments:[{filename:`Olympiad-2027-Team-Signup-Guide-${file}.pdf`,content:Buffer.from(guide.pdf,'base64'),contentType:'application/pdf'},{filename:`Olympiad-2027-Text-This-${file}.png`,content:Buffer.from(guide.png,'base64'),contentType:'image/png'}],disableFileAccess:true,disableUrlAccess:true};
    if(send){const receipt=await transport(pass).sendMail(message);if(receipt.accepted?.some((v:unknown)=>String(v).toLowerCase()===r.member)){outcome='sent';sent++;}}
    else{const built=await nodemailer.createTransport({streamTransport:true,buffer:true}).sendMail(message);if(await client.append(drafts,built.message as Buffer,['\\Draft'])){outcome='drafted';drafted++;}}
   }finally{await call('complete',{id:claim.id,state:outcome});}
  }
  await call('checked');
  return {sent,drafted};
 }catch(e){await call('checked',{error:e instanceof Error?e.message.slice(0,200):'Club replies need review'}).catch(()=>{});throw e;}
 finally{client.close();}
}
