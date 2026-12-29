-- Goes live together with the wider company search in cloud-outreach/apollo.ts.
-- 1. Companies Sean wants reached through a personal introduction, or that a club member already works with,
--    never get the automatic cold email. The website address catches different spellings of the name.
-- 2. The search starts again at page 1, because the page number now walks the new searches.
-- Sending caps, sending hours, credit budget and email wording are untouched.
insert into olympiad_private.outreach_exclusions(company_key,domain,reason)
select olympiad_private.outreach_company_key(v.name),v.domain,v.reason from (values
 ('Transwestern','transwestern.com','Personal introduction (Dec 2026 list of 25)'),
 ('Commercial Properties, Inc.','cpiaz.com','Personal introduction (Dec 2026 list of 25)'),
 ('Stevens-Leinweber Construction','stevensleinweber.com','Personal introduction (Dec 2026 list of 25)'),
 ('Layton Construction','laytonconstruction.com','Personal introduction (Dec 2026 list of 25)'),
 ('ViaWest Group','viawestgroup.com','Personal introduction (Dec 2026 list of 25)'),
 ('Kimley-Horn','kimley-horn.com','Personal introduction (Dec 2026 list of 25)'),
 ('Wentworth Property Company','wentprop.com','Personal introduction (Dec 2026 list of 25)'),
 ('Corgan','corgan.com','Personal introduction (Dec 2026 list of 25)'),
 ('Seefried Industrial Properties','seefriedproperties.com','Personal introduction (Dec 2026 list of 25)'),
 ('SPS+ Architects','spsplusarchitects.com','Personal introduction (Dec 2026 list of 25)'),
 ('Greystar','greystar.com','Personal introduction (Dec 2026 list of 25)'),
 ('National Bank of Arizona','nbarizona.com','Personal introduction (Dec 2026 list of 25)'),
 ('Gammage & Burnham','gblaw.com','Personal introduction (Dec 2026 list of 25)'),
 ('Avison Young','avisonyoung.com','Personal introduction (Dec 2026 list of 25)'),
 ('Phoenix Commercial Advisors','pcaemail.com','Personal introduction (Dec 2026 list of 25)'),
 ('Metro Commercial Properties','mcpaz.com','Personal introduction (Dec 2026 list of 25)'),
 ('Hines','hines.com','Personal introduction (Dec 2026 list of 25)'),
 ('Prologis','prologis.com','Personal introduction (Dec 2026 list of 25)'),
 ('VanTrust Real Estate','vantrustre.com','Personal introduction (Dec 2026 list of 25)'),
 ('Graycor','graycor.com','Personal introduction (Dec 2026 list of 25)'),
 ('Alcorn Construction','alcornci.com','Personal introduction (Dec 2026 list of 25)'),
 ('JE Dunn Construction','jedunn.com','Personal introduction (Dec 2026 list of 25)'),
 ('W.E. O''Neil Construction','weoneil.com','Personal introduction (Dec 2026 list of 25)'),
 ('DAVIS','thedavisexperience.com','Personal introduction (Dec 2026 list of 25)'),
 ('Trammell Crow Company','trammellcrow.com','Personal introduction (Dec 2026 list of 25)'),
 ('Goodmans Interior Structures','goodmans.com','Club member already has this relationship'),
 ('Sundt Construction','sundt.com','Club member already has this relationship'),
 ('SDB Contracting Services','sdb.com','Club member already has this relationship'),
 ('McCarthy Building Companies','mccarthy.com','Club member already has this relationship'),
 ('Arizona Public Service','aps.com','Club member already has this relationship'),
 ('Kitchell','kitchell.com','Club member already has this relationship'),
 ('Bankers Trust','bankerstrust.com','Club member already has this relationship')
) v(name,domain,reason)
on conflict(company_key) do update set domain=coalesce(outreach_exclusions.domain,excluded.domain);

update olympiad_private.outreach_apollo_config set page=1 where id;
