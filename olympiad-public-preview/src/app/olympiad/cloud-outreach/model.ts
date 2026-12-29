export const sender='scaldwell@saguaros.com';
// Brian helps Sean reply, so he is copied on recaps, alerts and every email to a company (Sean, 2026-12-22).
export const recapCc='bess@saguaros.com';
// Reply-To names both, so a plain "Reply" from a company reaches Brian too, not only "Reply all".
export const companyCopies={cc:recapCc,replyTo:[sender,recapCc]};
// A Saguaros colleague writing to a company is our side of the conversation, never the company's reply.
export const teammate=(from:(string|undefined)[])=>!from.includes(sender)&&from.some(a=>!!a?.toLowerCase().endsWith('@saguaros.com'));
export const automaticSubject=(subject='')=>/^\s*(?:automatic reply|auto(?:matic)?[- ]?(?:reply|response)|out of (?:the )?office)/i.test(subject);
export function gmailHex(id:string){if(!/^\d+$/.test(id))throw Error('Invalid provider ID');return BigInt(id).toString(16);}
export function replyText(text:string){return text.split(/\r?\n(?:On .{0,250}wrote:|From:|_{5,}|>{1})/i)[0].trim().slice(0,20000);}
export function htmlText(html:string){return html.replace(/<br\b[^>]*>/gi,'\n').replace(/<\/(?:p|div|tr|blockquote)>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>{const cp=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):+n;return Number.isFinite(cp)&&cp>=0&&cp<=0x10FFFF?String.fromCodePoint(cp):'\uFFFD';}).replace(/&(nbsp|amp|lt|gt|quot|rsquo|lsquo);/gi,entity=>({'nbsp':' ','amp':'&','lt':'<','gt':'>','quot':'"','rsquo':"'",'lsquo':"'"}[entity.slice(1,-1).toLowerCase()]!));}
// Any of these phrases is a sticky opt-out. "please stop by" style invitations are not.
export const optOutPattern=/unsubscribe|remove (?:me|us|my (?:email|address|name))|take (?:me|us) off|no,? thanks|no thank you|do not (?:email|contact)|don'?t (?:email|contact)|stop (?:emailing|e-mailing|contacting|sending|messaging|reaching out)|please stop(?!\s+(?:by|in|over))|opt(?:ed)?[ -](?:me |us )?out/;
const bouncePattern=/undeliverable|delivery (?:status|failure)|recipient (?:not found|unknown)|couldn.t be delivered|address not found/;
// A recipient calling the email spam or abuse. Any match pauses all sending (see safety.ts).
// "found it in my spam folder" is not a complaint; marking it as spam is. Neither is a mail server rejecting
// a message as spam: that is a bounce and counts toward the bounce limit.
export function complaintReply(subject:string,text:string){
 const s=(subject+' '+text).replace(/[‘’]/g,"'").toLowerCase();
 if(/\bnot (?:as )?spam\b/.test(s)||bouncePattern.test(s))return false;
 return /\b(?:reported|reporting|marked|marking|flagged|flagging)\b[^.\n]{0,40}\b(?:spam|junk|phishing|abuse)\b|\b(?:report|mark|flag) (?:this|it|you|your e?-?mails?|these|them) (?:as|for) (?:spam|junk|abuse)\b|\bthis is spam\b|\bstop spamming\b|\bspamming (?:me|us)\b|\bunsolicited (?:e-?mail|email|message|solicitation)/.test(s);
}
// Outgoing outreach advertises a one-step unsubscribe. A reply to this mailto address
// arrives from the recipient with subject "unsubscribe", which the monitor records as an opt-out.
export const listUnsubscribe=`<mailto:${sender}?subject=unsubscribe>`;
export function classifyReply(subject:string,text:string,automatic=false){
 // Quoted invitations may retain the footer even without email quote markers.
 const reply=text.replace(/[‘’]/g,"'").replace(/It's a fun day out of the office for a great cause\./gi,'').replace(/If it's not a fit, let me know and I won't follow up\./gi,'').replace(/If this isn't a fit, let me know and I won't follow up\./gi,'').replace(/^(?:Olympiad Chairman \| The Saguaros|Olympiad 2027 Chairman, The Saguaros|602-388-0896[^\n]*|The Saguaros \| [^\n]*)\s*$/gmi,'').replace(/Reply 'no thanks' and I'll take you off my list\./gi,'');
 const s=(subject+' '+reply).toLowerCase();
 // A reply whose first line is just "Stop" is an opt-out too.
 const first=reply.split('\n').map(l=>l.trim()).find(Boolean)||'';
 if(optOutPattern.test(s)||/^stop[.!]*$/i.test(first))return 'opted_out';
 if(bouncePattern.test(s))return 'bounced';
 if(automatic||/out of (?:the )?office|automatic reply|on vacation/.test(s))return 'out_of_office';
 if(/not interested|not a fit|decline|not participating/.test(s))return 'declined';
 if(/interested|send (?:me|us|them|over)|send.{0,30}(?:details|overview|information)|learn more|tell me more|let.s (?:talk|chat)|schedule (?:a |some )?(?:call|time)|adding our|please send to them/.test(s))return 'interested';
 return 'reply';
}
// The cloud sender only sends Monday to Friday, Arizona time (no DST, so America/Phoenix is stable).
export function arizonaWeekend(now=new Date()){const day=new Intl.DateTimeFormat('en-US',{timeZone:'America/Phoenix',weekday:'short'}).format(now);return day==='Sat'||day==='Sun';}
// No company email on these Arizona dates (month-day), every year.
const holidays:Record<string,string>={'12-24':'Christmas Eve','12-25':'Christmas Day','01-01':"New Year's Day"};
export function arizonaHoliday(now=new Date()):string|null{const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Phoenix',month:'2-digit',day:'2-digit'}).formatToParts(now),v=(t:string)=>p.find(x=>x.type===t)?.value;return holidays[`${v('month')}-${v('day')}`]??null;}

// Gmail All Mail may include unsent drafts. Outbound activity needs a Sent label.
export function recordableMail(outbound:boolean,flags?:Set<string>,labels?:Set<string>){
 if(flags?.has('\\Draft')||labels?.has('\\Draft'))return false;
 return !outbound||!!labels?.has('\\Sent');
}

export function isMailboxDraft(m:{flags?:Set<string>;labels?:Set<string>}){return !!(m.flags?.has('\\Draft')||m.labels?.has('\\Draft'));}
type Tracked={email:string|null;thread:string|null};
// One lookup for every tracked company, so the reply monitor reads recent mail once instead of searching Gmail per company.
// The conversation wins over the address, and the first tracked company wins a tie.
export function prospectMatcher<T extends Tracked>(prospects:T[]){
 const threads=new Map<string,T>(),emails=new Map<string,T>(),order=new Map(prospects.map((p,i)=>[p,i]));
 for(const p of prospects){const e=p.email?.toLowerCase();if(p.thread&&!threads.has(p.thread))threads.set(p.thread,p);if(e&&!emails.has(e))emails.set(e,p);}
 return (thread:string,addresses:string[]):T|undefined=>threads.get(thread)||addresses.map(a=>emails.get(a.toLowerCase())).filter((p):p is T=>!!p).sort((x,y)=>order.get(x)!-order.get(y)!)[0];
}

// A new message from a company that is not a no, a bounce or an automatic answer, and was not already alerted as interested.
export function needsReply(result:{inserted?:boolean;alert?:boolean},outbound:boolean,kind:string){return !!result.inserted&&!result.alert&&!outbound&&kind==='reply';}
// One email to Sean and Brian: interested companies first, then replies with no draft that still need an answer.
export function replyAlert(interested:string[],replies:string[]){
 const total=interested.length+replies.length,count=(n:number)=>`${n} new ${interested.length&&!replies.length?'interested ':''}repl${n===1?'y':'ies'}`;
 const parts=[
  ...(interested.length?['INTERESTED\nReplies remain unsent for your review. Open the Gmail conversation to find its draft. If a draft is missing, check the company notes before creating another.',...interested]:[]),
  ...(replies.length?['NEEDS YOUR ANSWER\nThese companies wrote back. No draft was made, so please read and answer them.',...replies]:[]),
  'Chairman tracker: https://chairman.scottsdaleolympiad.com/#prospect-tracker'];
 return {subject:`Olympiad outreach: ${count(total)}`,text:parts.join('\n\n')};
}
