const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('the home page is searchable and names one address',()=>{
 const page=read('src/app/olympiad/page.tsx');
 assert.match(page,/path: "\/"/);
 assert.doesNotMatch(page,/index: false/);
 assert.match(read('src/app/olympiad/pages.ts'),/index = true/);
});
test('private pages stay out of search',()=>{
 for(const page of ['organizer','join'])assert.match(read(`src/app/olympiad/${page}/page.tsx`),/index:\s*false/);
 const config=read('next.config.ts');
 for(const source of ['/olympiad/invite','/olympiad/join','/olympiad/auth/:path*','/olympiad/api/:path*'])assert.ok(config.includes(`'${source}'`),source);
 assert.match(config,/missing: \[\{ type: 'host' as const, value: 'scottsdaleolympiad\.com' \}\]/);
});
test('the sitemap lists public pages only',()=>assert.doesNotMatch(read('src/app/sitemap.ts'),/organizer|invite|join|companies|sponsorships|api/));
test('sponsorships stays out of search while it shows 2026 prices',()=>assert.match(read('src/app/sponsorships/page.tsx'),/index: false/));
test('pages with their own address match the links that open them',()=>{
 const pages=read('src/app/olympiad/pages.ts');
 for(const [route,view] of [['tax-credit','tax-credit'],['team-guide','guide'],['sponsorships','fundraising']]){assert.ok(pages.includes(`"/${route}"`),route);assert.ok(read(`src/app/${route}/page.tsx`).includes(`page="${view}"`),view);}
 assert.doesNotMatch(read('next.config.ts'),/'\/tax-credit', /);
});
