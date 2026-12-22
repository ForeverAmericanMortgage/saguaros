const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('the home page is searchable and names one address',()=>{
 const page=read('src/app/olympiad/page.tsx');
 assert.match(page,/robots: \{ index: true, follow: true \}/);
 assert.match(page,/canonical: "\/"/);
});
test('private pages stay out of search',()=>{
 for(const page of ['organizer','join'])assert.match(read(`src/app/olympiad/${page}/page.tsx`),/index:\s*false/);
 const config=read('next.config.ts');
 for(const source of ['/olympiad/invite','/olympiad/join','/olympiad/auth/:path*','/olympiad/api/:path*'])assert.ok(config.includes(`'${source}'`),source);
 assert.match(config,/missing: \[\{ type: 'host' as const, value: 'scottsdaleolympiad\.com' \}\]/);
});
test('the sitemap lists public pages only',()=>assert.doesNotMatch(read('src/app/sitemap.ts'),/organizer|invite|join|companies|api/));
