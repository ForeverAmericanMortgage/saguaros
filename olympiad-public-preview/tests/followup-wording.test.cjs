const test=require('node:test');const assert=require('node:assert/strict');const ts=require('typescript');const fs=require('node:fs');
const load=path=>{const m={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(m,m.exports);return m.exports;};
const {followupCopy,eventStory}=load('src/app/olympiad/cloud-outreach/copy.ts');const {EVENT}=load('src/app/olympiad/event.ts');
const ADDR='4400 N. Scottsdale Rd., Ste 9-725, Scottsdale, AZ 85251';
test('follow-up names the real event date and never a relative year',()=>{
 const body=followupCopy('Jane',ADDR);
 assert.ok(body.includes(`The event is ${EVENT.dateLong} at ${EVENT.venue}`));
 assert.doesNotMatch(body,/\b(?:next|this|last|coming) (?:year|spring|month)\b/i);
 assert.doesNotMatch(eventStory,/\bnext year\b/i);
 assert.doesNotMatch(body,/[\u2013\u2014]/);assert.ok(body.split(/\s+/).length<=220);
});
test('follow-up matches the newest wording approved in the database',()=>{
 const dir='supabase/migrations/',latest=fs.readdirSync(dir).sort().filter(f=>/function olympiad_private\.approved_followup_copy/i.test(fs.readFileSync(dir+f,'utf8'))).at(-1);
 const parts=[...fs.readFileSync(dir+latest,'utf8').matchAll(/\$copy\$([\s\S]*?)\$copy\$/g)].map(m=>m[1]);assert.equal(parts.length,2);
 assert.equal(followupCopy('Jane',ADDR).split('\n\nSean Caldwell')[0],parts[0]+'Jane'+parts[1]);
});
