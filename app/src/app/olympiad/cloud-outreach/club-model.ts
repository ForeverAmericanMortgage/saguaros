import {optOutPattern} from './model';
// Replies to Sean's personal check-in with club members ("Olympiad '27"). Wording approved by Sean, 2026-12-23.
// Only a short, clear yes or "I'll get back to you" is ever answered automatically. Everything else becomes an
// unsent draft, because these are his closest friends and a wrong answer costs more than a slow one.
export type ClubKind='yes'|'later'|'no'|'review'|'ignore';
export const clubSubject=(subject='')=>/^\s*(?:re:\s*)*olympiad ['\u2018\u2019]27\s*$/i.test(subject);
// Drop the club email signature, which carries phone numbers, links and quotes.
export function clubText(text:string){
 const lines=text.replace(/[\u2018\u2019]/g,"'").split(/\r?\n/);
 const end=lines.findIndex(l=>/^\s*(?:<https?:|\[?https?:|sent from my|--\s*$|\*?.{0,60}active member)/i.test(l));
 return (end<0?lines:lines.slice(0,end)).join('\n').replace(/\s+/g,' ').trim();
}
const no=/\bno longer\b|\b(?:won't|will not)\b(?! (?:be )?(?:un)?till?\b)|\bnot (?:coming|doing|participating|returning|this year|going|able|in)\b|\bcan't\b|\bpass(?:ing)?\b|\bout this year\b/i;
const unsure=/[?@]|\d{3}[-. )]*\d{3}|\b(?:not|no|nope|don't|doesn't|didn't|isn't|aren't|can't|cannot|won't|unfortunately|tbd|unsure|maybe|might|may|probably|possibly|hopefully|should|could|would|if|but|except|unless|sorry|stop|remove|wrong|left|moved|instead|reach out to|call|phone|contact|meet|cost|price|sponsor\w*|donat\w*)\b/i;
const yes=/\ball (?:will be|are|of them are|of them will be) (?:back|in|coming)\b|\b100\s?%|\bfor sure\b|\bconfirmed\b|\bdefinitely\b|\babsolutely\b|\bcount (?:me|us|them) in\b|\b(?:we're|we are|they're|they are|i'm|i am|are|is|all) (?:all )?(?:in|coming back|back|returning)(?=[\s.!,]|$)|\bwill (?:all )?be (?:back|there)\b|\blocked in\b/i;
const later=/\bget back to you\b|\blet you know\b|\bkeep you posted\b|\bcircle back\b|\b(?:let me|i'll|i will) (?:check|ask|find out|look|take a look|confirm|reach out)\b|\bafter the (?:first|holidays?|new year)\b/i;
export function classifyClub(raw:string):ClubKind{
 const s=clubText(raw);
 if(!s)return 'review';
 if(optOutPattern.test(s.toLowerCase()))return 'ignore';
 if(s.split(' ').length>45||unsure.test(s))return no.test(s)&&!yes.test(s)&&!/\?/.test(s)?'no':'review';
 return yes.test(s)?'yes':later.test(s)?'later':'review';
}
const sheet="I'm simplifying the team signup process, so I attached a one-pager on how teams will sign up.";
const link="Your link is right on it, and there's a picture too if it's easier to text.";
export function clubCopy(kind:Exclude<ClubKind,'ignore'>){
 if(kind==='yes')return `That's awesome, brother. I appreciate you.\n\n${sheet}\n\nIf you've got 2 seconds and it's your own team, here's how you sign up. If it's a team you're bringing back, just send them this. ${link}\n\nMy boy!\n\nSean`;
 if(kind==='later')return `All good, brother. No rush. I appreciate you.\n\n${sheet}\n\nWhen you hear back from your teams, just send them this. ${link}\n\nMy boy!\n\nSean`;
 if(kind==='no')return `All good, brother. I appreciate you letting me know.\n\n${sheet}\n\nIf anybody else comes to mind, just send them this. ${link}\n\nMy boy!\n\nSean`;
 return `Appreciate you getting back to me, brother.\n\n${sheet}\n\nIf you're bringing a team, just send them this. ${link}\n\nMy boy!\n\nSean`;
}
export const automatic=(kind:ClubKind)=>kind==='yes'||kind==='later';
export type ThreadMail={from:string;at:number;draft:boolean;outbound:boolean};
export const clubWaitMs=15*60000;
// Sean always comes first: his own reply or draft in the thread means there is nothing to do here.
export function clubTurn(thread:ThreadMail[],member:string,now:number):'answer'|'wait'|'answered'|'none'{
 const mail=thread.filter(m=>!m.draft).sort((a,b)=>a.at-b.at),first=mail.findIndex(m=>m.from===member);
 if(first<1||!mail[0].outbound)return 'none';
 if(mail.slice(first).some(m=>m.outbound))return 'answered';
 if(thread.some(m=>m.draft))return 'wait';
 return now-mail[mail.length-1].at<clubWaitMs?'wait':'answer';
}
export function clubHours(now=new Date()){const h=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Phoenix',hour:'numeric',hourCycle:'h23'}).format(now);return h>=8&&h<20;}
