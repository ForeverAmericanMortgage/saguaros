const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const root=path.resolve(__dirname,'../src/app/olympiad');
function load(file){const mod={exports:{}};const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(`(function(require,module,exports){${code}\n})`,{Intl})(name=>load(path.resolve(path.dirname(file),name)+'.ts'),mod,mod.exports);return mod.exports;}
const m=load(path.join(root,'fundraising-model.ts'));
const team={id:'db5ba4bd-311c-42b6-83f4-58ecbf09c42c',team_name:'Test'};
test('Dollar amounts become exact cents',()=>{for(const [text,cents] of [['500',50000],['$1,250.50',125050],['0.99'.replace('0.','1.'),199],['19.99',1999],['1000000',100000000],['10.5',1050]])assert.equal(m.dollarsToCents(text),cents,text);});
test('Anything that is not a clear positive amount is refused',()=>{for(const bad of ['','-50','0','0.50','abc','1,00','1.234','1e5','1000001',500,null])assert.throws(()=>m.dollarsToCents(bad),undefined,String(bad));});
test('The same note for the same team makes the same reference, so it cannot count twice',()=>{const a=m.ledgerEntry('event',team,'500','Check  1042'),b=m.ledgerEntry('event',team,'500','check 1042 ');assert.equal(a.source_transaction_id,b.source_transaction_id);assert.notEqual(a.source_transaction_id,m.ledgerEntry('event',team,'500','check 1043').source_transaction_id);assert.equal(a.status,'posted');assert.ok(a.source_transaction_id.length<=200);assert.throws(()=>m.ledgerEntry('event',team,'500',' '));});
test('Last season names read cleanly',()=>{assert.equal(m.shortTeamName('Two Brothers Realty (1)'),'Two Brothers Realty');assert.equal(m.shortTeamName('Arizona Home Group - Keller Williams Realty Sonoran Living'),'Arizona Home Group');assert.equal(m.shortTeamName('Tiffany & Bosco P.A.'),'Tiffany & Bosco P.A.');});
test('Every reason an order can wait for has its own plain explanation',()=>{const sql=fs.readFileSync(path.resolve(__dirname,'../supabase/migrations/20261229020000_squarespace_leaderboard.sql'),'utf8');
 const reasons=sql.match(/hold_reason in \(([^)]*)\)/)[1].match(/[a-z_]+/g).filter(r=>r!=='refunded');assert.ok(reasons.length>=8);
 const fallback=m.holdText('something-else');for(const r of reasons)assert.notEqual(m.holdText(r),fallback,r);});
