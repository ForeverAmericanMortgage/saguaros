const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:n=>{const k=Object.keys(mocks).find(k=>n.endsWith(k));return k?mocks[k]:n==='server-only'?{}:require(n);},Buffer,process:{env:{}},Date,console});return exports;}
const dir='src/app/olympiad/';const model=load(dir+'cloud-outreach/model.ts');
const cc=model.recapCc;
// The rule the monitor used before it searched once: first by conversation, then by address.
const original=(ps,tid,addrs)=>ps.find(p=>p.thread===tid)||ps.find(p=>addrs.includes(p.email.toLowerCase()));
test('single-pass matching agrees with the original rule',()=>{
 let seed=7;const r=n=>(seed=(seed*1103515245+12345)%2147483648)%n;
 for(let k=0;k<300;k++){const ps=Array.from({length:40},(_,id)=>({id,email:`P${r(30)}@Example.com`,thread:r(3)?`t${r(30)}`:null}));const match=model.prospectMatcher(ps);
  for(let j=0;j<20;j++){const tid=`t${r(45)}`,a=[`p${r(45)}@example.com`,`p${r(45)}@example.com`];assert.equal(match(tid,a)?.id,original(ps,tid,a)?.id);}}
 assert.equal(model.prospectMatcher([{email:null,thread:null}])('x',['a@b.com']),undefined);
});
function monitor(messages,{notices=[],installed=true}={}){
 const safety=[],calls=[],mails=[],searches=[];let bodies=0;
 const client={connect:async()=>{},close(){},list:async()=>[{path:'All',specialUse:'\\All'},{path:'Junk',specialUse:'\\Junk'}],getMailboxLock:async p=>{client.p=p;return{release(){}};},
  search:async q=>{if(q.gmraw)return client.p==='All'?notices.map(m=>m.uid):[];searches.push(q);return client.p==='All'?messages.map(m=>m.uid):[];},fetchAll:async ids=>[...messages,...notices].filter(m=>ids.includes(m.uid)),
  fetchOne:async uid=>{bodies++;return{source:Buffer.from('Subject: '+(messages.find(m=>m.uid===uid).subject||'Re: Olympiad')+'\r\n\r\n'+messages.find(m=>m.uid===uid).text)};}};
 const prospects=Array.from({length:1500},(_,i)=>({id:'id'+i,company:'Co '+i,email:`p${i}@co${i}.com`,thread:null}));
 const db={rpc:async(fn,a)=>{if(fn==='organizer_safety_worker'){if(!installed)return{error:{code:'PGRST202'}};calls.push(['safety',a.p_data]);safety.push(a.p_data);return{data:{recorded:true}};}calls.push([a.p_action,a.p_data]);return{data:a.p_action==='claim'?{credential:'x',since:'2026-12-20T00:00:00Z',prospects,seen:['3']}:a.p_action==='message'?{inserted:true,alert:a.p_data.kind==='interested'}:{}};}};
 const safetyModel=load(dir+'cloud-outreach/safety-model.ts');
 const safetyLib={...load(dir+'cloud-outreach/safety.ts',{'./secret':{workerKey:()=>'k',unseal:x=>x},'./mailbox':{},'./model':model,'./safety-model':safetyModel}),deliverSenderAlert:async()=>{}};
 const route=load(dir+'api/outreach-cloud/run/route.ts',{'next/server':{NextResponse:{json:(d,o)=>({d,status:o.status})}},'supabase-js':{createClient:()=>db},'pilot/server':{pilotConfiguration:()=>({configured:true})},'cloud-outreach/secret':{workerAuthorized:()=>true,workerKey:()=>'k',unseal:x=>x},'cloud-outreach/mailbox':{mailbox:()=>client,transport:()=>({sendMail:async m=>{mails.push(m);}})},'cloud-outreach/drafts':{syncGmailDrafts:async()=>({})},'cloud-outreach/interest':{prepareInterestedReply:async()=>({})},'cloud-outreach/club':{answerClubReplies:async()=>({})},'cloud-outreach/usage':{refreshUsage:async()=>{}},'cloud-outreach/notifications':{deliverNotification:async()=>{}},'cloud-outreach/model':model,'cloud-outreach/safety':safetyLib,'cloud-outreach/safety-model':safetyModel});
 return route.GET({}).then(res=>({res,calls,mails,searches,safety,bodies}));
}
const mail=(uid,from,text)=>({uid,emailId:String(uid),threadId:String(uid+1000),flags:new Set(),labels:new Set(),internalDate:new Date('2026-12-21'),envelope:{from:[{address:from}],to:[{address:model.sender}]},text});
test('1,500 companies need one search per folder; only tracked, unseen replies are read',async()=>{
 const x=await monitor([mail(1,'P1499@co1499.com','Please send an overview'),mail(2,'newsletter@example.com','hello'),mail(3,'p3@co3.com','already recorded')]);
 assert.equal(x.res.status,200);assert.equal(x.searches.length,2);assert.equal(x.bodies,1);
 const recorded=x.calls.filter(c=>c[0]==='message');assert.equal(recorded.length,1);assert.equal(recorded[0][1].prospect_id,'id1499');
 assert.ok(x.calls.some(c=>c[0]==='complete'&&c[1].checked_at));
 assert.equal(x.mails.length,1);assert.equal(x.mails[0].to,model.sender);assert.equal(x.mails[0].cc,cc);
});
test('an oversized backlog is reported instead of marked checked',async()=>{
 const x=await monitor(Array.from({length:5001},(_,i)=>mail(i+10,'x@example.com','')));
 assert.equal(x.res.status,503);assert.ok(!x.calls.some(c=>c[0]==='complete'&&c[1].checked_at));
});
test('Brian is copied on every email to a company and gets plain replies too',async()=>{
 const built=await require('nodemailer').createTransport({streamTransport:true,buffer:true}).sendMail({from:model.sender,to:'x@example.com',...model.companyCopies,subject:'s',text:'t'});
 const p=await require('mailparser').simpleParser(built.message);
 assert.equal(p.cc.value[0].address,cc);assert.deepEqual(p.replyTo.value.map(a=>a.address),[model.sender,cc]);assert.equal(p.to.value.length,1);
 for(const f of ['api/outreach-cloud/send/route.ts','cloud-outreach/drafts.ts','cloud-outreach/interest.ts'])assert.match(fs.readFileSync(dir+f,'utf8'),/to:(?:a|draft|p)\.(?:contact_)?email,\.\.\.companyCopies,/);
});
test('a reply from Brian counts as ours: no alert, no opt-out, no complaint',async()=>{
 for(const text of ['I am interested in learning more about your team','No thanks needed, happy to help','I marked this as spam by mistake']){
  const b=mail(1,'Bess@saguaros.com',text);b.envelope.to=[{address:'p7@co7.com'}];
  const x=await monitor([b]);const r=x.calls.filter(c=>c[0]==='message');
  assert.equal(x.res.status,200);assert.equal(r.length,1);assert.equal(r[0][1].outbound,true);assert.equal(r[0][1].prospect_id,'id7');assert.equal(x.safety.length,0);
 }
});
test('out-of-office from Brian never touches a company record',async()=>{
 const b=mail(1,'bess@saguaros.com','Back Monday');b.envelope.to=[{address:'p7@co7.com'}];b.subject='Automatic reply: A spring team day';
 const x=await monitor([b]);assert.equal(x.res.status,200);assert.equal(x.calls.filter(c=>c[0]==='message').length,0);
 assert.equal(model.automaticSubject('Automatic reply: Hi'),true);assert.equal(model.automaticSubject('Re: A spring team day out of the office?'),false);
});
test('the company replying with Brian copied is still the company',async()=>{
 const m=mail(1,'p7@co7.com','Please send an overview');m.envelope.cc=[{address:cc}];
 const x=await monitor([m]);const r=x.calls.find(c=>c[0]==='message')[1];assert.equal(r.outbound,false);assert.equal(r.kind,'interested');assert.equal(x.mails.length,1);
});
test('a spam complaint pauses first, then records an opt-out; the monitor still works before the database script',async()=>{
 const m=[mail(1,'p5@co5.com','I reported this as spam')];
 const x=await monitor(m);assert.equal(x.res.status,200);assert.equal(x.safety[0].kind,'complaint');
 assert.ok(x.calls.findIndex(c=>c[0]==='safety')<x.calls.findIndex(c=>c[0]==='message'));assert.equal(x.calls.find(c=>c[0]==='message')[1].kind,'opted_out');
 const y=await monitor(m,{installed:false});assert.equal(y.res.status,200);assert.equal(y.calls.find(c=>c[0]==='message')[1].kind,'opted_out');
});
test('abuse notices from outside pause sending; a Saguaros reply to our own alert does not',async()=>{
 const n=(uid,from)=>({...mail(uid,from,''),envelope:{from:[{address:from}],subject:'Re: Abuse notice received'}});
 const x=await monitor([],{notices:[n(71,'Bess@saguaros.com'),n(72,'abuse@provider.example')]});
 assert.equal(x.safety.length,1);assert.equal(x.safety[0].message_id,'48');
});
test('every reply that needs an answer is alerted, and a no or an automatic answer is not',async()=>{
 const x=await monitor([mail(10,'p10@co10.com','How about Monday?'),mail(11,'p11@co11.com','Not interested'),mail(12,'p12@co12.com','I am out of the office until Tuesday')]);
 assert.equal(x.mails.length,1);assert.equal(x.res.d.reply_alerts,1);assert.equal(x.res.d.interest_alerts,0);
 assert.equal(x.mails[0].subject,'Olympiad outreach: 1 new reply');assert.match(x.mails[0].text,/NEEDS YOUR ANSWER[\s\S]*Co 10\nHow about Monday\?/);assert.doesNotMatch(x.mails[0].text,/Co 11|Co 12|INTERESTED/);
 const both=await monitor([mail(20,'p20@co20.com','Please send an overview'),mail(21,'p21@co21.com','How about Monday?')]);
 assert.equal(both.mails.length,1);assert.equal(both.mails[0].subject,'Olympiad outreach: 2 new replies');assert.ok(both.mails[0].text.indexOf('Co 20')<both.mails[0].text.indexOf('Co 21'));assert.equal(both.mails[0].cc,cc);
 const one=await monitor([mail(30,'p30@co30.com','Please send an overview')]);assert.equal(one.mails[0].subject,'Olympiad outreach: 1 new interested reply');
 assert.equal((await monitor([mail(40,'p40@co40.com','Not interested')])).mails.length,0);
});
