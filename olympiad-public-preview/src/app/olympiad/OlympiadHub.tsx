"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import PilotExperience from "./pilot/PilotExperience";
import Leaderboard from "./Leaderboard";
// Keep the shared styles above the home pages, whose own styles build on them.
import styles from "./olympiad.module.css";
import HomePage from "./home/HomePage";
import TaxCredit from "./home/TaxCredit";
import MemberLink from "./home/MemberLink";
import { captureMember } from "./member-referral";
import { viewHref, viewPaths, type PageView } from "./pages";
import { ProductExplorer, ImpactStories, TeamQuestions, RecipientCommunity, NewTeamGuide } from "./OlympiadStories";

const views = ["home", "leaderboard", "fundraising", "tax-credit", "impact", "guide", "teams", "captain", "invite", "signin", "members"] as const;
type View = typeof views[number] | "public-team";
// Older links and in-page anchors that open one of the views above.
const aliases: Record<string, View> = { "supported-charities": "impact", "new-teams": "guide", "event-day": "guide", questions: "guide", register: "captain", team: "captain" };
const homeAnchors = ["interest", "how-it-works"];
const notices = [
  { tag: "SAVE THE DATE", title: "Olympiad is Friday, April 16, 2027.", body: "We’re back at Scottsdale Stadium. Game schedule, parking and check-in times will be posted here." },
  { tag: "CAPTAINS", title: "First captains’ meeting: early February.", body: "We’ll send the invite with all the details to registered captains." },
  { tag: "GET STARTED", title: "Pick a captain and register.", body: "Bring together at least six teammates and start planning your path to $3,000. Your roster can wait." },
];

function Arrow() { return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19 19 5M5 5h14v14" /></svg>; }

/** page is set on addresses that open straight to one view, such as /tax-credit. */
export default function OlympiadHub({ page }: { page?: PageView }) {
  const pilotDirty = useRef(false);
  const acceptedHash = useRef("");
  const [publicTeamSlug, setPublicTeamSlug] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState<View>(page ?? "home");
  useEffect(() => {
    captureMember(window.location.search);
    const dirty = (event: Event) => { pilotDirty.current = Boolean((event as CustomEvent).detail); };
    window.addEventListener("olympiad-dirty", dirty);
    return () => window.removeEventListener("olympiad-dirty", dirty);
  }, []);
  useEffect(() => {
    const sync = () => {
      if (pilotDirty.current && window.location.hash !== acceptedHash.current) {
        if (!window.confirm("You have unsaved changes. Leave without saving?")) { window.history.replaceState(null,"",window.location.pathname + window.location.search + acceptedHash.current); return; }
        pilotDirty.current = false;
      }
      acceptedHash.current = window.location.hash;
      const key = window.location.hash.slice(1);
      if (key === "olympiad-content") return;
      const next = aliases[key] ?? key;
      const known = (views as readonly string[]).includes(next);
      // Every other view belongs to the home page, so leave this address for it.
      if (page && (known || key.startsWith("team/") || homeAnchors.includes(key)) && next !== page) { window.location.replace(key === "home" ? "/" : `/#${key}`); return; }
      setMenuOpen(false);
      if (key.startsWith("team/")) { setPublicTeamSlug(key.slice(5)); setView("public-team"); window.scrollTo({ top: 0, behavior: "instant" }); return; }
      setView(known ? next as View : page ?? "home");
      // The section may not be on screen yet when arriving from another view.
      if (homeAnchors.includes(key)) requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView()));
    };
    sync(); window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [page]);
  useEffect(() => {
    document.getElementById("olympiad-content")?.focus({preventScroll:true});
  }, [view]);
  const navigate = (next: View) => {
    // Views with their own address load there. The browser itself warns about unsaved changes on the way out.
    if (next !== page && (page || next in viewPaths)) { window.location.assign(viewHref(next)); return; }
    if (pilotDirty.current && !window.confirm("You have unsaved changes. Leave without saving?")) return;
    pilotDirty.current = false;
    if (next === page) { setMenuOpen(false); window.scrollTo({ top: 0, behavior: "instant" }); return; }
    const show = () => { setView(next); setMenuOpen(false); };
    const arrive = () => { window.location.assign(`#${next}`); window.scrollTo({ top: 0, behavior: "instant" }); };
    // Pages cross-fade where the browser supports it.
    if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => { flushSync(show); arrive(); });
    else { show(); arrive(); }
  };
  const nav = (label: string, next: View) => <button className={view === next ? styles.navActive : ""} aria-current={view === next ? "page" : undefined} onClick={()=>navigate(next)}>{label}</button>;

  return <div className={styles.hub} data-view={view}>
    <a className={styles.skipLink} href="#olympiad-content">Skip to content</a>
    <div className={styles.previewBar}><span><b>April 16, 2027</b><i className={styles.barNote}> · Registration is open</i></span><span className={styles.previewLinks}><a href="mailto:scaldwell@saguaros.com?subject=Olympiad%202027%20registration%20help">Questions? Email us</a><button onClick={()=>navigate("invite")}>Invite a business <Arrow/></button></span></div>
    <header className={styles.header}><button className={styles.brand} onClick={()=>navigate("home")} aria-label="Olympiad home"><Image className={styles.brandLogo} src="/olympiad/saguaros.png" alt="" width={70} height={47} /><span><small>THE SAGUAROS PRESENT</small><b>OLYMPIAD <em>2027</em></b></span></button><button className={styles.menuToggle} aria-expanded={menuOpen} aria-controls="olympiad-navigation" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?"Close":"Menu"}</button><nav id="olympiad-navigation" className={menuOpen?styles.menuExpanded:undefined} aria-label="Main navigation">{nav("Team guide", "guide")}{nav("Teams", "teams")}{nav("Fundraising", "fundraising")}{nav("Impact", "impact")}</nav><div className={styles.headerActions}><button className={styles.outline} onClick={()=>navigate("signin")}>Manage my team</button><button className={`${styles.primary} ${styles.headerRegister}`} onClick={()=>navigate("captain")}>Register your team <Arrow/></button></div></header>

    <div id="olympiad-content" tabIndex={-1} className={styles.contentRoot}>
    {view === "home" && <HomePage onNavigate={navigate}/>}
    {view === "tax-credit" && <TaxCredit/>}
    {view === "members" && <MemberLink/>}
    {(view === "fundraising" || view === "impact" || view === "guide") && <main>
      <div className={styles.breadcrumb}><button onClick={()=>navigate("home")}>← Overview</button><h1>{view==="fundraising"?"Fundraising and sponsorships":view==="impact"?"Our impact":"Olympiad team guide"}</h1></div>
      {view === "fundraising" && <ProductExplorer/>}
      {view === "impact" && <><ImpactStories/><RecipientCommunity/></>}
      {view === "guide" && <><NewTeamGuide/>
      <section className={`${styles.section} ${styles.updatesSection}`}><div><span className={styles.eyebrow}>THE BULLETIN BOARD</span><h2>In the loop.<br/><em>Ready for the day.</em></h2><p>One place for the latest updates, deadlines and what comes next.</p></div><div>{notices.map((n,i)=><article className={styles.notice} key={`${n.title}-${i}`}><span className={styles.eyebrow}>{n.tag}</span><h3>{n.title}</h3><p>{n.body}</p></article>)}</div></section>
      <section className={styles.section} id="event-day"><div className={styles.sectionTop}><div><span className={styles.eyebrow}>WHAT TO EXPECT</span><h2>A day worth showing up for.</h2></div><p className={styles.sideNote}>Based on past Olympiads.<br/>2027 schedule and times to follow.</p></div><div className={styles.dayFlow}>{[["Check in & connect","Pick up team shirts, find your spot and meet the businesses around you."],["Opening celebration","A welcome from the Saguaros and a look at who your fundraising helps."],["Team field games","Rotate through games like cornhole, Pop-a-Shot and dodgeball. Medals go to the winners."],["Finals & awards","Championship rounds, industry fundraising cups and a toast to the season."]].map(([title,body],i)=><div key={title}><span>0{i+1}</span><h3>{title}</h3><p>{body}</p></div>)}</div></section>
<TeamQuestions/></>}
    </main>}
    {(["teams","captain","signin","invite","public-team"] as View[]).includes(view) && <main><PilotExperience accessIntent={view === "signin" ? "returning" : "new"} mode={view === "public-team" ? "team" : view === "signin" ? "captain" : view as "teams" | "captain" | "invite"} slug={publicTeamSlug} onNavigate={hash=>{window.location.hash=hash;window.scrollTo({top:0,behavior:"instant"});}}/></main>}
    {view === "leaderboard" && <Leaderboard />}
    </div>
    <footer className={styles.footer}><div><strong>THE SAGUAROS</strong><p>Good people. Doing good for Arizona’s kids.</p></div><div className={styles.footerEvent}><b>OLYMPIAD 2027</b><span>Scottsdale Stadium · Scottsdale, Arizona</span><small>Friday, April 16, 2027. Schedule and check-in times to follow.</small></div><div className={styles.footerContact}><b>Questions?</b><a href="mailto:scaldwell@saguaros.com?subject=Olympiad%202027%20question">scaldwell@saguaros.com</a><nav aria-label="More about Olympiad"><a href="/team-guide">Team guide</a><a href="/sponsorships">Sponsorships</a><a href="/tax-credit">Arizona tax credit</a><a href={viewHref("leaderboard")}>Past results</a></nav><nav aria-label="Olympiad policies"><a href="/olympiad/privacy">Privacy</a><a href="/olympiad/terms">Terms</a><a href={viewHref("members")}>Saguaros members</a></nav><nav aria-label="The Saguaros on social media"><a href="https://www.instagram.com/thesaguaros" target="_blank" rel="noreferrer">Instagram</a><a href="https://www.facebook.com/thesaguaros" target="_blank" rel="noreferrer">Facebook</a><a href="https://www.linkedin.com/company/thesaguaros" target="_blank" rel="noreferrer">LinkedIn</a><a href="https://www.saguaros.com/" target="_blank" rel="noreferrer">saguaros.com <Arrow/></a></nav></div></footer>
  </div>;
}
