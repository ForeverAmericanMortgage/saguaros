const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const src=fs.readFileSync(path.resolve(__dirname,'../src/app/olympiad/member-referral.ts'),'utf8');
const m={exports:{}};
new Function('module','exports',ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(m,m.exports);
const {matchMember,memberMessage,shareLinks,startingName}=m.exports;
const event={dateLong:'Friday, April 16, 2027',venue:'Scottsdale Stadium'};
test('a plain-name link finds a member listed with (P)',()=>{
 const list=[{id:'1',name:'Blake Rivers (P)'},{id:'2',name:'Alex Stone'}];
 assert.equal(matchMember(list,'blake-rivers'),'1');
 assert.equal(matchMember(list,'blake-rivers-p'),'1');
 assert.equal(matchMember(list,'alex-stone'),'2');
 assert.equal(matchMember([...list,{id:'3',name:'Blake Rivers'}],'blake-rivers'),'3');
 assert.equal(matchMember([...list,{id:'4',name:'Blake Rivers (P)'}],'blake-rivers'),'');
 assert.equal(matchMember(list,''),'');
});
test('share buttons carry the whole message and the member link',()=>{
 const message=memberMessage('Alex Stone',event);
 assert.match(message,/\?member=alex-stone$/);
 const links=shareLinks(' Alex Stone ',`${message} Q&A #1`);
 assert.equal(decodeURIComponent(links.text.split('body=')[1]),`${message} Q&A #1`);
 assert.equal(new URL(links.gmail).searchParams.get('body'),`${message} Q&A #1\n\nAlex Stone`);
 assert.equal(new URLSearchParams(links.email.split('?').slice(1).join('?')).get('body'),`${message} Q&A #1\n\nAlex Stone`);
 assert.equal(links.signup,'/?member=alex-stone#register');
});
test('the share page starts with the name in a personal link',()=>{
 assert.equal(startingName('?member=alex-stone'),'Alex Stone');
 assert.equal(startingName(''),'');
});
