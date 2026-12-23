const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:n=>{const k=Object.keys(mocks).find(k=>n.endsWith(k));return k?mocks[k]:n==='server-only'?{}:require(n);},Buffer,process:{env:{}},Date,Intl,console});return exports;}
const dir='src/app/olympiad/cloud-outreach/',model=load(dir+'model.ts'),club=load(dir+'club-model.ts',{'./model':model}),safety=load(dir+'safety-model.ts');
const sean=model.sender,pal='pal@saguaros.com',noon=new Date('2026-12-28T19:00:00Z');
test('only a short clear yes or a promise to get back is answered automatically',()=>{
 for(const [text,kind] of [
  ['Hey there, all will be back.\n\nHappy Holidays brother. Looking forward to you crushing it!\n\nPal\n\nSent from my iPhone','yes'],
  ['Yo! Acme and Bravo are in 100%. Working on Charlie and will have plenty of others joining as well.\n\n<http://saguaros.com/>\nPal\n602-555-0100','yes'],
  ['They’re in!','yes'],['Acme for sure','yes'],['I’m in','yes'],
  ["Hey Sean, hope all is well. I just reached out to my buddy at Acme. I'll get back to you soon.",'later'],['Let me check with them','later'],
  ['Acme is confirmed. Best contact is: Jo - jo@acme.com','review'],['On another note is there a flyer for the latest info?','review'],
  ["Acme and Bravo for sure. Charlie is no longer around, thus will not participate.",'review'],['Acme is not confirmed','review'],
  ['Acme is probably in','review'],['All are in except Bravo','review'],['Are they in?','review'],['Call me','review'],['Merry Christmas brother!','review'],['','review'],
  ["Acme won't be back this year",'no'],['We are not coming','no'],["We're out this year",'review'],['Please remove me from this','ignore'],
  ["I'll take a look probably won't be till after the first of the year. I know Acme is probably solid if you reach out.",'review']])assert.equal(club.classifyClub(text),kind,text);
 for(const s of ["Re: Olympiad '27","RE: Re: Olympiad ’27"])assert.ok(club.clubSubject(s));
 for(const s of ['Olympiad outreach: 1 new interested reply',"Re: Olympiad '27 budget",'Re: Olympiad'])assert.ok(!club.clubSubject(s));
 for(const k of ['yes','later','no','review'])assert.ok(!/https?:|\.com|[\u2013\u2014]/.test(club.clubCopy(k)));
});
async function run({texts=['All will be back'],extra=[],mode='auto',now=noon,ago=30,claim={id:'c1'},guide,cc,auto,installed=true,accepted=[pal],throwSend}={}){
 const calls=[],mails=[],drafts=[],at=min=>+now-min*60000;let uid=0;
 const M=(from,min,o={})=>({uid:++uid,emailId:String(uid),threadId:'500',flags:new Set(),labels:new Set(o.draft?['\\Draft']:[]),internalDate:new Date(at(min)),envelope:{subject:"Re: Olympiad '27",from:[{address:from}],to:[{address:sean}],cc},text:o.text,auto});
 const box=[M(sean,500),...texts.map((t,i)=>M(pal,ago+texts.length-1-i,{text:t})),...extra.map(e=>M(e.from,e.min,e))];
 const client={connect:async()=>{},close(){},list:async()=>[{path:'All',specialUse:'\\All'},{path:'Drafts',specialUse:'\\Drafts'}],getMailboxLock:async()=>({release(){}}),
  search:async()=>box.map(m=>m.uid),fetchAll:async()=>box,fetchOne:async u=>{const m=box.find(x=>x.uid===u);return{source:Buffer.from(`Subject: Re: Olympiad '27\r\nMessage-ID: <m${u}@x>\r\n${m.auto?'Auto-Submitted: auto-replied\r\n':''}\r\n${m.text||''}`)};},
  append:async(p,b,f)=>{drafts.push({p,b,f});return true;}};
 const db={rpc:async(fn,a)=>{assert.equal(fn,'organizer_club_worker');if(!installed)return{error:{code:'PGRST202'}};calls.push([a.p_action,a.p_data]);
  return{data:{start:mode==='off'?{skip:true}:{mode,credential:'x',since:'2026-12-23T00:00:00Z',members:[pal]},guide:guide||{name:"Pal O'Friend",pdf:'cGRm',png:'cG5n'},claim}[a.p_action]||{}};}};
 const lib=load(dir+'club.ts',{'./mailbox':{mailbox:()=>client,transport:()=>({sendMail:async m=>{mails.push(m);if(throwSend)throw Error('x');return{accepted};}})},'./secret':{workerKey:()=>'k',unseal:x=>x},'./safety-model':safety,'./club-model':club,'./model':model});
 const result=await lib.answerClubReplies(db,Date.now()+60000,now).catch(e=>({threw:e.message}));
 return{result,calls,mails,drafts,did:a=>calls.filter(c=>c[0]===a).map(c=>c[1])};
}
test('a clear yes gets one threaded reply with both files, claimed before it is sent',async()=>{
 const x=await run();assert.equal(x.mails.length,1);const m=x.mails[0];
 assert.equal(m.to,pal);assert.equal(m.cc,undefined);assert.equal(m.inReplyTo,'<m2@x>');assert.equal(m.subject,"Re: Olympiad '27");assert.equal(m.attachments.length,2);assert.equal(m.attachments[0].filename,'Olympiad-2027-Team-Signup-Guide-Pal-O-Friend.pdf');
 assert.match(m.text,/^That's awesome, brother/);assert.equal(x.did('claim')[0].action,'send');assert.equal(x.did('complete')[0].state,'sent');
});
test('anything unclear is saved as a draft and never sent',async()=>{
 for(const o of [{texts:['All will be back?']},{texts:['Is there a flyer?','Acme is confirmed']},{mode:'draft'},{cc:[{address:'x@y.com'}]},{extra:[{from:'other@saguaros.com',min:40,text:'we are in'}]}]){const x=await run(o);assert.equal(x.mails.length,0);assert.equal(x.drafts.length,1,JSON.stringify(o));assert.equal(x.did('claim')[0].action,'draft');}
});
test('Sean comes first, and nothing goes out early, twice, at night or while switched off',async()=>{
 const answered=await run({extra:[{from:sean,min:5}]});assert.equal(answered.did('answered').length,1);
 for(const x of [answered,await run({extra:[{from:sean,min:5,draft:true}]}),await run({ago:5}),await run({claim:{skip:true}}),await run({mode:'off'}),await run({installed:false}),await run({auto:true}),await run({texts:['stop emailing me']}),await run({now:new Date('2026-12-28T06:00:00Z')}),await run({guide:{missing:true}})]){assert.equal(x.mails.length,0);assert.equal(x.drafts.length,0);}
});
test('an uncertain send is recorded and not repeated',async()=>{
 for(const o of [{throwSend:true},{accepted:[]}]){const x=await run(o);assert.equal(x.mails.length,1);assert.equal(x.did('complete')[0].state,'uncertain');}
});
test('holidays and weekends are answered like any other day',async()=>{
 for(const d of ['2026-12-24','2026-12-25','2026-12-26','2027-01-01']){const now=new Date(d+'T19:00:00Z'),x=await run({now});assert.equal(x.mails.length,1,d);}
});
