// Stand-in logos for public teams whose captain has not added one yet, taken from each company's own website
// (Sean, 2026-12-22). A captain's upload always wins. The captain hub and chairman portal never use these,
// so a team without a logo still shows as missing one there.
const files:Record<string,string>={
 '407b3e95-d782-4c3e-9431-701193a09a98':'bright-home-energy', // brighthomeenergy.com
 '7d82727c-025a-40c3-9fd6-ddf8c9fe1eca':'multivestors-group', // multivestorsgroup.com
 'ca84f5df-dc68-4d03-a824-4d977e0d18d2':'rg', // rgcre.com, Rein & Grossoehme
 '54df0405-933f-4ddc-bdf4-e2eea47aaeec':'the-brokery', // thebrokery.com
 '7f88f53f-e5ce-49e1-97be-75791e791041':'trinet', // trinet.com
 'a9b75391-e674-41cf-b895-c3d529ed18b3':'western-retail-advisors', // w-retail.com
};
export function publicLogo(teamId:string,uploaded?:string):string|undefined{return uploaded??(files[teamId]?`/olympiad/teams/${files[teamId]}.png`:undefined);}
