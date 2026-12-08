import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import DATA from "./data/reels.json";

const ease = [0.22, 1, 0.36, 1];
const BASE = import.meta.env.BASE_URL;
const M = `${BASE}m/`;
const JOB = "https://jobs.ashbyhq.com/intro/2fad5e16-7ff6-4d78-a4b5-fa20d2614452";
const IG = "https://www.instagram.com/useintro/";
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* each phrase is true for one of the three reels below: the line I open on sits 10 s, 27 s and 41 s into the original */
const HERO_WORDS = ["ten seconds in.", "half a minute in.", "at the very end."];

/* kept = [start, end] seconds inside the original reel, in the order they play in my cut */
const CUTS = [
  {
    id: "cuts", tab: "Steven Borrelli", reel: "Dfz3n3fojhQ", srcLen: 41.1, len: 21,
    who: "Steven Borrelli", role: "Founder, Cuts Clothing", views: 483,
    kept: [[10.0, 16.98], [17.14, 19.44], [0.0, 7.52], [7.92, 9.74]],
    theirs: "In my early days, I would have said top-line revenue, but the metrics that I most pay attention to now…",
    mine: "They look up their bank account and they see that revenue is coming in every day, but they're not paying attention to…",
    hook: "Young founders watch the wrong number",
    why: "The line every founder recognises, money coming in every day and bills nobody planned for, starts ten seconds in. The cut opens on it, then gives his answer, and ends on him saying it's the one young founders miss.",
    caption: "Revenue coming in every day doesn't mean you're fine.\n\n@stevenborrelli (Founder of @cuts) on the number young founders forget to watch.",
  },
  {
    id: "modern", tab: "Steven Eidelman", reel: "DerkkKGI9KK", srcLen: 43.7, len: 28,
    who: "Steven Eidelman", role: "Founder & CEO, Modern Animal", views: 655,
    kept: [[27.38, 34.12], [15.38, 19.74], [20.0, 27.06], [36.46, 43.66]],
    theirs: "When you're in that really challenging place as a founder, the walls literally feel like they're closing in.",
    mine: "The hard part is not when you're in the action, it's actually the absence of action.",
    hook: "The hardest part of building a company",
    why: "The surprise in this reel is that the hard part is when nothing is happening: no investor meeting, no deal. He says it half a minute in. The cut leads with it, keeps the walls-closing-in line once instead of twice, and ends on his advice.",
    caption: "The hardest stretch isn't the busy one. It's when nothing is happening.\n\n@steveneidelman (Founder & CEO of @modernanimal) on the story founders tell themselves in the quiet weeks.",
  },
  {
    id: "vsco", tab: "Joel Flory", reel: "DfU9Ub8IiPP", srcLen: 48.6, len: 30,
    who: "Joel Flory", role: "Co-founder, VSCO", views: 596,
    kept: [[32.55, 34.6], [41.0, 48.62], [14.3, 19.46], [19.76, 28.24], [28.24, 32.12]],
    theirs: "One of the books that I recommend that all entrepreneurs read is Peak by Chip Conley.",
    mine: "People say, I can't imagine life without… check out my shoes, check out my hat, check out my VSCO. Then you know you've made it.",
    hook: "You know your product made it when people say this",
    why: "The original spends its first fourteen seconds on a book title. The payoff, people saying \"check out my VSCO\", is the very last line. The cut opens on that and then explains why it happens.",
    caption: "You know you've made it when people say \"check out my ___\" about your product.\n\n@joel_flory (Co-founder of @vsco) on building something people make part of who they are.",
  },
];

const PLAN = [
  ["Find the line people would repeat", "Every Intro interview has one sentence a founder would screenshot. I watch the full take and mark it before cutting anything."],
  ["Open on it, and put it on screen", "That line plays in the first second, with a short title in your yellow so people who scroll on mute still get it. The setup comes after."],
  ["Post two openings, keep the better one", "Same reel, two different first lines. After a few days keep the one people watched longer and write down why, so every edit gets a little smarter."],
  ["Turn one interview into a week of reels", "Your expert shoots already hold several strong ideas each. One sit-down becomes three to five reels, plus covers and captions in your style."],
];

const fmt = (s) => `0:${String(Math.round(s)).padStart(2, "0")}`;
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 1 : 1).replace(/\.0$/, "")}K` : String(n));

function useSmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    let lenis, id = 0, alive = true;
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#" || !lenis) return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -84 }); }
    };
    import("lenis").then(({ default: Lenis }) => {
      if (!alive) return;
      lenis = new Lenis({ lerp: 0.1 });
      const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
      id = requestAnimationFrame(raf);
    });
    document.addEventListener("click", onClick);
    return () => { alive = false; cancelAnimationFrame(id); lenis?.destroy(); document.removeEventListener("click", onClick); };
  }, []);
}

function Reveal({ children, delay = 0, className = "", y = 22, as = "div", ...rest }) {
  const C = motion[as];
  return (
    <C className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, delay, ease }} {...rest}>
      {children}
    </C>
  );
}

function RotatingWord({ word }) {
  return (
    <span className="relative inline-block h-[1.12em] overflow-hidden align-top">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="mark inline-flex" initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)", transition: { duration: 0.25, ease: "easeIn" } }} transition={{ duration: 0.55, ease }}>
          {word}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const BTN = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition duration-300 active:scale-[.97]";
const Chev = () => <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;

function ConceptStrip() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-7 items-center justify-center bg-hi px-3 text-center text-[12px] leading-none text-ink">
      <span>Concept by <a href="https://dhruvpaleja.vercel.app" className="underline underline-offset-2">Dhruv Paleja</a> &middot; not an official Intro site</span>
    </div>
  );
}

function Nav() {
  return (
    <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="fixed inset-x-0 top-7 z-50 border-b border-ink/8 bg-cream/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <a href="#top" aria-label="Back to top" className="flex items-baseline gap-2">
          <span className="text-[22px] font-black leading-none tracking-[-0.05em]">dhruv</span>
          <span className="hidden text-[14px] text-mute sm:inline">for Intro</span>
        </a>
        <nav className="mx-auto hidden items-center gap-8 text-[15px] text-mute md:flex">
          {[["#reels", "Your reels"], ["#cuts", "The re-cuts"], ["#plan", "The plan"], ["#me", "Me"]].map(([h, t]) => (
            <a key={h} href={h} className="transition hover:text-ink">{t}</a>
          ))}
        </nav>
        <a href={JOB} className={`${BTN} cta ml-auto px-4 py-2 text-[14px] font-bold md:ml-0`}>The role <Chev /></a>
      </div>
    </motion.header>
  );
}

/* live element: the phone plays every re-cut in turn, muted, with a progress line */
function HeroPhone() {
  const [i, setI] = useState(0);
  const [p, setP] = useState(0);
  const ref = useRef(null);
  const s = CUTS[i];
  useEffect(() => { setP(0); const v = ref.current; if (v) { v.currentTime = 0; v.play?.().catch(() => {}); } }, [i]);
  return (
    <div className="relative mx-auto w-[min(72vw,290px)] lg:w-[310px]">
      <div className="phone relative aspect-[9/16] overflow-hidden bg-ink">
        <video ref={ref} key={s.id} src={`${M}intro-${s.id}.mp4`} poster={`${M}intro-${s.id}.jpg`} muted playsInline autoPlay preload="metadata"
          onTimeUpdate={(e) => setP(e.currentTarget.currentTime / (e.currentTarget.duration || s.len))}
          onEnded={() => setI((i + 1) % CUTS.length)} className="h-full w-full object-cover" />
        <div className="absolute inset-x-4 top-3 h-[3px] overflow-hidden rounded-full bg-white/30"><div className="h-full bg-hi" style={{ width: `${p * 100}%` }} /></div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Pick a re-cut">
        {CUTS.map((x, n) => (
          <button key={x.id} role="tab" aria-selected={n === i} onClick={() => setI(n)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] transition ${n === i ? "bg-ink text-cream" : "bg-ink/6 text-mute hover:bg-ink/12"}`}>{x.tab}</button>
        ))}
      </div>
    </div>
  );
}

function Hero() {
  const [w, setW] = useState(0);
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yPhone = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const yBlob = useTransform(scrollYProgress, [0, 1], [0, -110]);
  useEffect(() => { if (reduced()) return; const id = setInterval(() => setW((x) => (x + 1) % HERO_WORDS.length), 2600); return () => clearInterval(id); }, []);
  const words = "Your experts' best lines come".split(" ");
  return (
    <section id="top" ref={ref} className="relative overflow-hidden px-5 pb-20 pt-36 sm:px-8 sm:pt-40 lg:pb-28">
      <motion.div style={{ y: yBlob }} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 top-10 h-[460px] w-[460px] rounded-full bg-hi/70 blur-[120px]" />
        <div className="absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-sand blur-[100px]" />
      </motion.div>
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="text-[15px] text-mute">For the Video Editor, Social Media role at Intro, made by Dhruv</motion.p>
          <h1 className="mt-5 font-bold leading-[0.98] tracking-[-0.05em] [font-size:clamp(2.6rem,6.2vw,5.6rem)]">
            {words.map((wd, n) => (
              <motion.span key={n} className="inline-block whitespace-pre" initial={{ opacity: 0, y: 26, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.8, delay: 0.08 + n * 0.06, ease }}>{wd} </motion.span>
            ))}
            <br />
            <RotatingWord word={HERO_WORDS[w]} />
          </h1>
          <Reveal delay={0.5}>
            <p className="mt-7 max-w-[540px] text-[19px] leading-relaxed text-mute">People scroll past before they get there. So I re-cut three of your reels so the line a founder would repeat plays in the first second. Same footage, same captions, ready to post.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#cuts" className={`${BTN} cta px-5 py-3 text-[15px] font-bold`}>Watch the re-cuts <Chev /></a>
              <a href="#reels" className={`${BTN} border border-ink/20 px-5 py-3 text-[16px] hover:bg-ink/5`}>See your last 25 reels</a>
            </div>
          </Reveal>
        </div>
        <motion.div style={{ y: yPhone }} initial={{ opacity: 0, y: 40, filter: "blur(12px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 1.1, delay: 0.3, ease }}>
          <HeroPhone />
        </motion.div>
      </div>
    </section>
  );
}

function Marquee() {
  const row = [...DATA.reels, ...DATA.reels];
  return (
    <section aria-label="Recent reels on @useintro" className="overflow-hidden border-y border-ink/8 bg-sand py-14 sm:py-16">
      <Reveal className="mx-auto mb-9 max-w-[1200px] px-5 sm:px-8">
        <p className="max-w-[640px] text-[18px] leading-relaxed text-mute">You film people most founders would pay to sit with. These are your latest reels on @useintro. The footage is already great.</p>
      </Reveal>
      <div className="flex w-max gap-4 [animation:ticker_90s_linear_infinite] hover:[animation-play-state:paused]">
        {row.map((r, n) => (
          <a key={n} href={`https://www.instagram.com/reel/${r.id}/`} className="group w-[150px] shrink-0 sm:w-[180px]">
            <div className="aspect-[9/16] overflow-hidden rounded-2xl bg-stone"><img src={`${M}c/${r.id}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" /></div>
          </a>
        ))}
      </div>
    </section>
  );
}

/* every reel in posting order; the three I re-cut are dark. Tap a bar to see its cover, first caption line and views. */
function Reels() {
  const list = useMemo(() => [...DATA.reels].reverse(), []);
  const [cur, setCur] = useState(() => list.find((r) => r.id === "DehRq4EoP9q"));
  const [mode, setMode] = useState("date");
  const shown = useMemo(() => (mode === "date" ? list : [...list].sort((a, b) => b.v - a.v)), [mode, list]);
  const picked = new Set(CUTS.map((c) => c.reel));
  const max = Math.max(...list.map((r) => r.v));
  const mid = median(list.map((r) => r.v));
  return (
    <section id="reels" className="px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <h2 className="max-w-[900px] leading-[1.02] tracking-[-0.045em] [font-size:clamp(2rem,4.4vw,3.8rem)]">One reel took off. The rest stay small.</h2>
          <p className="mt-5 max-w-[660px] text-[18px] leading-relaxed text-mute">Your last {list.length} reels, oldest on the left, counted on {DATA.checked}. A typical one gets about {k(mid)} views, from an account with {DATA.followers} followers. The dark bars are the three I re-cut. Tap any bar.</p>
        </Reveal>
        <Reveal className="mt-10 grid gap-6 rounded-[28px] bg-white p-5 shadow-[0_1px_0_rgba(30,29,36,.06)] sm:p-8 lg:grid-cols-[1fr_200px]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[15px] text-mute"><span className="mr-2 inline-block h-3 w-3 rounded-sm bg-ink align-middle" />Re-cut on this page</p>
              <p className="text-[15px] text-mute"><span className="mr-2 inline-block h-3 w-3 rounded-sm bg-stone align-middle" />Your other reels</p>
              <div className="ml-auto flex gap-1 rounded-full bg-cream p-1 text-[13px]" role="group" aria-label="Order the bars">
                {[["date", "In posting order"], ["views", "Most watched first"]].map(([key, t]) => (
                  <button key={key} onClick={() => setMode(key)} aria-pressed={mode === key} className={`rounded-full px-3 py-1.5 transition ${mode === key ? "bg-ink text-cream" : "text-mute hover:text-ink"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div className="relative mt-8 flex h-56 items-end gap-[4px] sm:h-72 sm:gap-[6px]">
              <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink/25" style={{ bottom: `${(Math.sqrt(mid) / Math.sqrt(max)) * 100}%` }}>
                <span className="absolute -top-6 right-0 text-[12px] text-mute">typical, {k(mid)}</span>
              </div>
              {shown.map((r) => (
                <motion.button layout key={r.id} transition={{ duration: 0.6, ease }} aria-label={`${r.t}: ${r.v} views`} onMouseEnter={() => setCur(r)} onFocus={() => setCur(r)} onClick={() => setCur(r)}
                  className="flex-1 rounded-t-[5px]" style={{ height: `${Math.max(3, (Math.sqrt(r.v) / Math.sqrt(max)) * 100)}%`, background: picked.has(r.id) ? "#1e1d24" : cur?.id === r.id ? "#fef8a0" : "#e8e4df", outline: cur?.id === r.id ? "2px solid #1e1d24" : "none", outlineOffset: 1 }} />
              ))}
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.a key={cur.id} href={`https://www.instagram.com/reel/${cur.id}/`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="grid grid-cols-[96px_1fr] gap-4 lg:block">
              <img src={`${M}c/${cur.id}.jpg`} alt="" className="aspect-[9/16] w-full rounded-xl object-cover" />
              <div className="lg:mt-3">
                <p className="tnum text-[28px] font-bold tracking-[-0.03em]">{cur.v.toLocaleString()}<span className="ml-2 text-[14px] font-normal text-mute">views</span></p>
                <p className="mt-1 line-clamp-4 text-[14px] leading-snug text-mute">{cur.t}</p>
              </div>
            </motion.a>
          </AnimatePresence>
        </Reveal>
        <Reveal><p className="mt-6 max-w-[760px] text-[15px] leading-relaxed text-mute">The reels open on the founder&rsquo;s face with no words on screen, and the line worth sharing often comes late. The three dark bars are three of your four quietest reels. In each, that line was already in the take.</p></Reveal>
      </div>
    </section>
  );
}

function Copy({ text }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); }); }}
      className={`${BTN} border border-ink/20 px-3 py-1.5 text-[13px] text-mute hover:bg-ink hover:text-cream`}>{ok ? "Copied" : "Copy"}</button>
  );
}

/* the original reel as a bar; the pieces I kept, numbered in the order they play in my cut */
function Order({ s }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[14px] text-mute">
        <span>0:00</span><span>Your reel, and the order my cut plays it in</span><span className="tnum">{fmt(s.srcLen)}</span>
      </div>
      <div className="relative mt-2 h-12 overflow-hidden rounded-xl bg-stone">
        {s.kept.map(([a, b], n) => (
          <motion.div key={`${s.id}-${n}`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, delay: n * 0.08, ease }}
            className={`absolute inset-y-0 flex origin-bottom items-center justify-center border-x-2 border-white text-[14px] font-bold ${n === 0 ? "bg-hi text-ink" : "bg-ink text-cream"}`}
            style={{ left: `${(a / s.srcLen) * 100}%`, width: `${((b - a) / s.srcLen) * 100}%` }}>{n + 1}</motion.div>
        ))}
      </div>
      <p className="mt-2 text-[13px] text-mute">Yellow is the new opening. Grey gaps are cut.</p>
    </div>
  );
}

/* the wow moment: flip the phone between your opening and mine */
function Cuts() {
  const [i, setI] = useState(0);
  const [side, setSide] = useState("mine");
  const [muted, setMuted] = useState(true);
  const ref = useRef(null);
  const s = CUTS[i];
  const src = side === "mine" ? `intro-${s.id}` : `orig-${s.id}`;
  useEffect(() => { const v = ref.current; if (v) { v.currentTime = 0; v.play?.().catch(() => {}); } }, [i, side]);
  return (
    <section id="cuts" className="px-3 pb-20 sm:px-6 sm:pb-28">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[32px] bg-sand px-5 py-12 sm:px-12 sm:py-16">
        <Reveal>
          <h2 className="max-w-[760px] leading-[1.02] tracking-[-0.045em] [font-size:clamp(2rem,4.4vw,3.8rem)]">Three reels, re-cut.</h2>
          <p className="mt-4 max-w-[600px] text-[18px] leading-relaxed text-mute">Pick one, then flip between how your reel opens and how mine does. Turn the sound on.</p>
        </Reveal>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Pick a reel">
          {CUTS.map((x, n) => (
            <button key={x.id} role="tab" aria-selected={n === i} onClick={() => { setI(n); setSide("mine"); }}
              className={`rounded-full px-4 py-2 text-[15px] transition ${n === i ? "bg-ink text-cream" : "bg-white/70 text-mute hover:bg-white"}`}>{x.tab}</button>
          ))}
        </div>
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[330px_1fr]">
          <div className="mx-auto w-[min(80vw,310px)] lg:w-[330px]">
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-white p-1 text-[14px]" role="group" aria-label="Which opening">
              {[["theirs", "Your opening"], ["mine", "My re-cut"]].map(([key, t]) => (
                <button key={key} onClick={() => setSide(key)} aria-pressed={side === key} className={`rounded-full px-3 py-2 font-bold transition ${side === key ? (key === "mine" ? "bg-hi text-ink" : "bg-ink text-cream") : "text-mute hover:text-ink"}`}>{t}</button>
              ))}
            </div>
            <div className="relative">
              <div className="phone relative aspect-[9/16] overflow-hidden bg-ink">
                <AnimatePresence mode="wait">
                  <motion.video ref={ref} key={src} src={`${M}${src}.mp4`} poster={`${M}${src}.jpg`} muted={muted} playsInline autoPlay loop preload="metadata"
                    initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease }} className="h-full w-full object-cover" />
                </AnimatePresence>
              </div>
              <button onClick={() => setMuted(!muted)} className={`${BTN} absolute bottom-4 right-4 bg-ink/80 px-3 py-2 text-[13px] text-cream backdrop-blur hover:bg-ink`}>{muted ? "Sound on" : "Mute"}</button>
            </div>
            {side === "theirs" && <p className="mt-3 text-center text-[13px] text-mute">First seven seconds of the reel on @useintro</p>}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={s.id} initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -8, filter: "blur(6px)" }} transition={{ duration: 0.45, ease }} className="space-y-7">
              <div>
                <p className="text-[24px] font-bold tracking-[-0.03em]">{s.who}</p>
                <p className="text-[15px] text-mute">{s.role} &middot; original reel: <span className="tnum">{s.views}</span> views</p>
                <p className="mt-4 max-w-[620px] text-[18px] leading-relaxed text-mute">{s.why}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-ink/12 bg-white/50 p-4">
                  <p className="text-[13px] text-mute">Your reel opens with</p>
                  <p className="mt-2 text-[16px] leading-snug">&ldquo;{s.theirs}&rdquo;</p>
                </div>
                <div className="rounded-2xl bg-hi p-4">
                  <p className="text-[13px] text-ink/60">My cut opens with</p>
                  <p className="mt-2 text-[17px] font-bold leading-snug tracking-[-0.01em]">&ldquo;{s.mine}&rdquo;</p>
                </div>
              </div>
              <Order s={s} />
              <div className="rounded-2xl bg-white p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-bold">Caption for Instagram</p>
                  <span className="ml-auto"><Copy text={s.caption} /></span>
                </div>
                <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-mute">{s.caption}</p>
                <p className="mt-3 text-[14px] text-mute">On-screen title: <b className="text-ink">{s.hook}</b></p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={`${M}intro-${s.id}.mp4`} download className={`${BTN} cta px-5 py-3 text-[15px] font-bold`}>Download the re-cut</a>
                <a href={`https://www.instagram.com/reel/${s.reel}/`} className={`${BTN} border border-ink/20 px-5 py-3 text-[15px] hover:bg-ink/5`}>See the original reel</a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Plan() {
  return (
    <section id="plan" className="px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="mx-auto max-w-[1200px]">
        <Reveal><h2 className="max-w-[820px] leading-[1.02] tracking-[-0.045em] [font-size:clamp(2rem,4.4vw,3.8rem)]">How I&rsquo;d edit every Intro reel.</h2></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {PLAN.map(([h, p], n) => (
            <Reveal key={h} delay={n * 0.06} className="rounded-3xl bg-white p-6 sm:p-7">
              <p className="tnum text-[14px] text-mute">Step {n + 1}</p>
              <p className="mt-3 text-[22px] font-bold tracking-[-0.03em]">{h}</p>
              <p className="mt-2 text-[16px] leading-relaxed text-mute">{p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Me() {
  return (
    <section id="me" className="px-3 pb-16 sm:px-6 sm:pb-24">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[32px] bg-ink px-5 py-14 text-cream sm:px-12 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <p className="text-[15px] text-cream/60">Video Editor, Social Media (Contract)</p>
            <h2 className="mt-3 leading-[1.02] tracking-[-0.05em] [font-size:clamp(2.1rem,4.4vw,3.7rem)]">I&rsquo;d love to <span className="mark text-ink">cut Intro&rsquo;s reels</span> every week.</h2>
            <p className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-cream/70">I&rsquo;m Dhruv, 20, from Mumbai. I edit my own videos, and I build a page like this for each company I&rsquo;d love to work with. Remote, async, and I can join immediately.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={JOB} className={`${BTN} bg-hi px-5 py-3 text-[16px] font-bold text-ink hover:bg-cream`}>The role on Ashby <Chev /></a>
              <a href="https://dhruvpaleja.vercel.app" className={`${BTN} border border-cream/25 px-5 py-3 text-[16px] hover:bg-cream/10`}>My work</a>
              <a href="https://www.linkedin.com/in/dhruvpaleja" className={`${BTN} border border-cream/25 px-5 py-3 text-[16px] hover:bg-cream/10`}>LinkedIn</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="space-y-3">
            {[
              ["I know which line people repeat", "From age 15 I was Head of Communications at Go Shoonya and did 600+ interviews. Finding the sentence worth clipping is most of that job."],
              ["I test and keep what works", "2 years of SEO and hands-on Meta and Google ads, plus video editing. I'm used to running two versions and keeping the winner."],
              ["I can build the boring parts too", "5 years with TypeScript, React, Node and Python. I co-founded Soul Yatri and built its backend, including an AI calling agent. The app is used by 5,000 astrologers."],
            ].map(([h, p]) => (
              <div key={h} className="rounded-2xl border border-cream/10 bg-cream/[.05] p-4 sm:p-5">
                <p className="text-[16px] font-bold tracking-[-0.01em]">{h}</p>
                <p className="mt-1 text-[15px] leading-snug text-cream/65">{p}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  useSmoothScroll();
  return (
    <>
      <ConceptStrip />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Reels />
        <Cuts />
        <Plan />
        <Me />
      </main>
      <footer className="px-5 pb-10 text-center text-[13px] leading-relaxed text-mute sm:px-8">
        Unsolicited concept by Dhruv Paleja, not affiliated with Intro. The reels, covers and footage belong to Intro and the experts, taken from <a href={IG} className="underline">instagram.com/useintro</a> for this review; the edits are mine. View counts read on {DATA.checked}. Nothing here has been posted anywhere.
      </footer>
    </>
  );
}
