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
function monitor(messages){
 const calls=[],mails=[],searches=[];let bodies=0;
 const client={connect:async()=>{},close(){},list:async()=>[{path:'All',specialUse:'\\All'},{path:'Junk',specialUse:'\\Junk'}],getMailboxLock:async p=>{client.p=p;return{release(){}};},
  search:async q=>{searches.push(q);return client.p==='All'?messages.map(m=>m.uid):[];},fetchAll:async ids=>messages.filter(m=>ids.includes(m.uid)),
  fetchOne:async uid=>{bodies++;return{source:Buffer.from('Subject: Re: Olympiad\r\n\r\n'+messages.find(m=>m.uid===uid).text)};}};
 const prospects=Array.from({length:1500},(_,i)=>({id:'id'+i,company:'Co '+i,email:`p${i}@co${i}.com`,thread:null}));
 const db={rpc:async(fn,a)=>{calls.push([a.p_action,a.p_data]);return{data:a.p_action==='claim'?{credential:'x',since:'2026-12-20T00:00:00Z',prospects,seen:['3']}:a.p_action==='message'?{inserted:true,alert:a.p_data.kind==='interested'}:{}};}};
 const route=load(dir+'api/outreach-cloud/run/route.ts',{'next/server':{NextResponse:{json:(d,o)=>({d,status:o.status})}},'supabase-js':{createClient:()=>db},'pilot/server':{pilotConfiguration:()=>({configured:true})},'cloud-outreach/secret':{workerAuthorized:()=>true,workerKey:()=>'k',unseal:x=>x},'cloud-outreach/mailbox':{mailbox:()=>client,transport:()=>({sendMail:async m=>{mails.push(m);}})},'cloud-outreach/drafts':{syncGmailDrafts:async()=>({})},'cloud-outreach/interest':{prepareInterestedReply:async()=>({})},'cloud-outreach/usage':{refreshUsage:async()=>{}},'cloud-outreach/notifications':{deliverNotification:async()=>{}},'cloud-outreach/model':model});
 return route.GET({}).then(res=>({res,calls,mails,searches,bodies}));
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
test('prospect email is never copied to the recap recipient',()=>{const s=fs.readFileSync(dir+'api/outreach-cloud/send/route.ts','utf8');assert.ok(!/\bcc:|recapCc/.test(s));});
