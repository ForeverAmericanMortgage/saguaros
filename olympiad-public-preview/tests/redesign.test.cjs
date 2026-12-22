const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
function load(name){const m={exports:{}};const src=fs.readFileSync(path.resolve(__dirname,'../src/app/olympiad',name),'utf8');
 new Function('module','exports',ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(m,m.exports);return m.exports;}
const {validateInterest}=load('interest-model.ts');
const {memberSlug,matchMember}=load('member-referral.ts');
const {daysToGameDay,timeToGameDay}=load('event.ts');
const good={name:' Pat Lee ',company:'Acme',email:'Pat@Acme.com',intent:'maybe'};
test('interest form trims and normalizes a valid lead',()=>assert.deepEqual(validateInterest(good).value,{name:'Pat Lee',company:'Acme',email:'pat@acme.com',phone:'',intent:'maybe',member:''}));
test('interest form rejects bad input',()=>{for(const bad of [{name:''},{company:' '},{email:'nope'},{intent:'toString'},{phone:'12'},{intent:'call'},{name:'a\nb'},{name:'<b>'}])assert.ok('error' in validateInterest({...good,...bad}),JSON.stringify(bad));});
test('an unusable referral never blocks a lead',()=>assert.equal(validateInterest({...good,member:'Bad Slug!'}).value.member,''));
test('member links match one exact name only',()=>{const m=[{id:'1',name:'José O’Neil'},{id:'2',name:'Sam Jones'},{id:'3',name:'Sam  Jones'}];
 assert.equal(memberSlug('José O’Neil'),'jose-o-neil');assert.equal(matchMember(m,'jose-o-neil'),'1');assert.equal(matchMember(m,'sam-jones'),'');assert.equal(matchMember(m,''),'');});
test('countdown follows the Arizona calendar and stops at zero',()=>{assert.equal(daysToGameDay(new Date('2026-12-22T17:00:00Z')),115);assert.equal(daysToGameDay(new Date('2027-04-16T06:59:00Z')),1);assert.equal(daysToGameDay(new Date('2027-04-16T07:00:00Z')),0);assert.equal(daysToGameDay(new Date('2027-05-01T07:00:00Z')),0);});
test('the live clock agrees with the day count and stops at zero',()=>{assert.deepEqual(timeToGameDay(new Date('2027-04-15T06:59:59Z')),{days:1,hours:0,minutes:0,seconds:1});assert.deepEqual(timeToGameDay(new Date('2027-05-01T00:00:00Z')),{days:0,hours:0,minutes:0,seconds:0});});
