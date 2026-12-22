const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const file='src/app/olympiad/team-logo-placeholders.ts',source=fs.readFileSync(file,'utf8'),m={};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:m});
test('stand-in logos exist and never replace a captain upload',()=>{
 const ids=source.match(/[0-9a-f]{8}-[0-9a-f-]{27}/g);assert.equal(ids.length,6);
 for(const id of ids){assert.ok(fs.existsSync('public'+m.publicLogo(id)),id);assert.equal(m.publicLogo(id,'/mine'),'/mine');}
 assert.equal(m.publicLogo('unknown'),undefined);
});
test('captain and chairman views still show which logos are missing',()=>{
 const s=fs.readFileSync('src/app/olympiad/api/pilot/route.ts','utf8');const organizer=s.indexOf("if (action === 'organizer') {");
 assert.equal(s.split('publicLogo(').length-1,4);assert.ok(s.lastIndexOf('publicLogo(')<organizer||s.indexOf("webLogoUrls")>s.lastIndexOf('publicLogo('));
});
