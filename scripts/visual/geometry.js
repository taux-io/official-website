// Geometry the other audits cannot see.
//
//   node scripts/visual/geometry.js
//   GEOMETRY_WIDTHS=375,1500 node scripts/visual/geometry.js
//   GEOMETRY_SHARD=1/2 node scripts/visual/geometry.js   (and 2/2: the other half of the routes)
//
// contrast reads colour, contract reads what a route declares, check:design
// reads what the author wrote. None of them looks at where anything actually
// lands, and three things live exactly there.
//
//   1. Horizontal overflow. A type scale that grew by a step is exactly the
//      change that pushes a fixed-width child past its container, and the
//      symptom — content clipped by <main>'s overflow-x-clip — is one a desktop
//      author never meets. Decision #49: grid and flex children default to
//      `min-width: auto`, so anything that cannot shrink bursts its parent, and
//      whether a given child needs `min-w-0` depends on its content rather than
//      its classes. No source rule can decide that; this measures it.
//
//   2. Each button grammar's radius and the floor under every touch target.
//      The radius is a token, but what a control renders after every utility,
//      media query and inherited rule has had its turn is not something a token
//      can promise. 44px is the floor issue 154 established.
//
//   3. The reading measure. 68 characters, and the unit is the point: every
//      container here is sized in pixels, so a type-scale change moves the line
//      length without moving a single template (issue #147). The
//      radius is a token, but what a control renders after every utility, media
//      query and inherited rule has had its turn is not something a token can
//      promise. 32px is the signature shape of this vocabulary; 44px is the
//      floor issue 154 established after the hamburger measured 40x31.
//
// FOUR CHECKS HAVE BEEN REMOVED HERE RATHER THAN LEFT PASSING. `advance`
// measured symbol advances inside monospace blocks and `box` measured whether
// the box-drawing lines in a <pre> agreed on width (decision #41); both went
// with the monospace faces. `curve` measured parallax canvases exposing an edge
// and went with the canvases. All three of those left with the brand reset
// (decision #53). `cover` asserted that a section band filled the screen and
// went three hours after it was written, when decision #54 made cover blocks
// content-height.
//
// `box` WAS NOT NAMED HERE UNTIL A SPEC REVIEW ASKED WHERE IT WENT. Spec #162
// listed it as "保留 — 與本次改動正交" and #187 counted four probes including
// it; the count that replaced it quietly substituted `measure`, so the drop read
// as a rename. The deletion was right; the silence was not. A check with nothing left to measure
// reports green forever and inflates the count of things being watched, which is
// worse than no check: it says the ground is covered when nobody is on it.
//
// THE WIDTHS ARE THE FIVE NAMED STEPS PLUS THREE THAT ARE NOT — see the constant for
// why those two are not breakpoints and still have to be measured.
//
// Reads the same route table and starts the browser the same way as its
// neighbours, so adding a page to site.toml brings it under all of them.

const { walk, DEFAULT_PATHS } = require("./walk");
const { LOCALES, measureFor } = require("../routes");

// /404 is a [[document]] rather than a [[page]], so it is not in ROUTES and
// neither contrast nor contract ever requests it — DESIGN.md says so of both.
// This audit walks it anyway. It used to be here for the box-drawing frame
// decision #41 was written about; that frame went with the monospace faces, and
// what is left is a route with a hero band, a pill and no gate but this one.

// THE FIVE NAMED STEPS PLUS THREE WIDTHS THAT ARE NOT STEPS.
//
// 600 / 768 / 961 / 1280 / 1500 are the first pixel of each named step in
// tailwind.config.js — where a responsive rule changes hands, and therefore
// where layout breaks. There are five of them; the design vocabulary calls
// itself six-tier because the sub-600 default counts as a tier, and it has no
// first pixel to sample. 375 stands in for it.
//
// 320, 375 and 720 are not steps and each is here for its own reason. 320 is
// the narrowest phone still worth serving. 375 is the common phone and the
// sub-600 tier's representative. 720 is the accessibility case: a 1440px window
// at 200% browser zoom, which lands between `tablet` and `laptop`.
//
// TWO OF THESE HAVE ALREADY BEEN LOST ONCE. Rewriting this list around the new
// steps silently dropped 320 and 720 while the comment above it still explained
// why they were measured; restoring them dropped 375 the same way. A list whose
// own documentation disagrees with it is the drift DESIGN.md opens against, and
// it has now happened twice in one branch.
const DEFAULT_WIDTHS = [320, 375, 600, 720, 768, 961, 1280, 1500];
const WIDTHS = process.env.GEOMETRY_WIDTHS
  ? process.env.GEOMETRY_WIDTHS.split(",").map((w) => Number(w.trim()))
  : DEFAULT_WIDTHS;




// WHICH ROUTES THIS RUN WALKS. All of them unless GEOMETRY_SHARD=K/N says
// otherwise, in which case route i belongs to shard (i mod N) + 1. CI runs the
// two halves as separate jobs: the walk is one page, one route after another,
// and this audit was the slowest part of the run. Every probe still runs on every
// route it names, so a shard changes which routes a job sees and never what a
// check means; `measure`'s "widest viewport" is a property of WIDTHS, not paths.
// Interleaved rather than split at the middle, so a run of similar pages (the
// five locales of one article) does not land in the same shard.
const SHARD = (() => {
  const raw = process.env.GEOMETRY_SHARD;
  if (!raw) return null;
  const m = /^(\d+)\/(\d+)$/.exec(raw.trim());
  const index = m && Number(m[1]);
  const total = m && Number(m[2]);
  if (!m || total < 1 || index < 1 || index > total) {
    throw new Error(`GEOMETRY_SHARD must look like 1/2 (K/N, 1 <= K <= N); got "${raw}"`);
  }
  return { index, total };
})();
const PATHS = SHARD
  ? DEFAULT_PATHS.filter((_, i) => i % SHARD.total === SHARD.index - 1)
  : DEFAULT_PATHS;

// A CHECK IS SWITCHED ON BY THE TICKET THAT MAKES IT SATISFIABLE — the same
// arrangement check-design.js uses, for the same reason: landing a check
// disabled and flipping it in the change that earns it keeps CI green commit to
// commit without an allowlist, and an allowlist is how a check decays into a
// warning nobody reads.
//
// Overflow landed off in issue 148 because it was the only one of the four that
// found anything, and what it found predated the change that added it. Issue
// 151 cleared all six: min-w-0 on the grid and flex items that would not shrink
// below their content, and a correction to this check for the one finding that
// was never a defect.
// The phone heights the `fold` probe runs at. Width AND height, unlike
// DEFAULT_WIDTHS, because a fold is a height question and every other probe
// here has been answering it at 900px.
const PHONE_VIEWPORTS = [
  { name: "375x812", width: 375, height: 812 },
  { name: "390x844", width: 390, height: 844 },
  { name: "412x915", width: 412, height: 915 },
];

const CHECKS = {
  overflow: { enabled: true, turnedOnBy: "issue 151" },
  measure: { enabled: true, turnedOnBy: "#188 — the reading measure" },
  control: { enabled: true, turnedOnBy: "#185 — the ghost pill" },
  "first-paragraph": { enabled: true, turnedOnBy: "v5.2 — the first sentence sat 1.6 screens down on every long-form route" },
  fold: { enabled: true, turnedOnBy: "the Gestalt pass — the CTA cleared a fold nothing measured" },
  "art-clear": { enabled: true, turnedOnBy: "decision 189 — the hero art is coloured and the contrast audit cannot see it" },
};

// The pill's declared radius and the floor for a touch target, both measured on
// the rendered control rather than read from a token.
//
// 9999px, not the 32px it was: decision #54 moved --radius-control to the pill
// step. A browser clamps the painted corner to half the box, but the computed
// value is the declared one, which is what this compares. check:design can see that
// a template wrote `rounded-control`; only the browser knows what it resolved
// to after every utility, media query and inherited rule had its turn.
// Two button grammars, two radii. The primary CTA is the pill; the secondary
// utility rect takes the 8px step. One expectation for both was right only
// while there was one grammar.
const BUTTON_RADIUS_PX = { btn: 9999, "btn-quiet": 8 };
const TOUCH_TARGET_MIN_PX = 44;
// The reading measure, in characters. DESIGN.md sets 68 rather than the 75
// usually quoted for Latin because Chinese sets denser.
//
// THE UNIT IS THE WHOLE POINT. Every container on this site is sized in pixels,
// and issue #147 is what happens when the two are confused: collapsing body from
// 17px to 16px left every container exactly as wide and put more characters on
// each line, so /pqc-migration drifted from 70.8ch to 85.2ch without one
// template changing. Nothing caught it, because no source rule can — how wide a
// paragraph ends up depends on its ancestors, its type size and its face.
//
// Half a character of slack for sub-pixel rounding.
// THE LIMIT IS PER WRITING SYSTEM, AND THE PAGE SAYS WHICH ONE IT IS.
//
// 68 was chosen for Chinese, which sets denser than the 75 usually quoted for
// Latin; DESIGN.md holds the table and marks which values were measured. Only
// the Chinese one was — the rest are read off typographic convention and are
// named there as estimates rather than mixed in with it.
//
// The probe picks its limit from `document.documentElement.lang` rather than
// from a list threaded in beside the route. A parallel list is a second place
// to say which language a page is in, and the two would agree until someone
// edited one.
const MEASURE_MAX_CH = 68;
const MEASURE_TOLERANCE_CH = 0.5;
// Short runs are labels, captions and table cells that happen to be in a <p>.
// A measure is about sustained reading; forty characters is where that starts.
const MEASURE_MIN_CHARS = 40;

// ---------------------------------------------------------------------------
function measureOverflowInPage() {
  const de = document.documentElement;
  const limit = de.clientWidth;
  const culprits = [];

  const reported = [];
  for (const el of document.querySelectorAll("body *")) {
    const b = el.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) continue;
    // 1px of slack for sub-pixel rounding on a full-width element.
    if (b.right <= limit + 1) continue;

    // An element the author positioned off-screen on purpose declares it: the
    // menu overlay is fixed inset-0 and its children sit wherever it puts them
    // while it is closed.
    if (el.closest("[inert]")) continue;

    // A shape inside an <svg> cannot overflow independently of the <svg> — its
    // box is the drawing's coordinate space projected onto the screen. Reporting
    // <rect>, <path> and <circle> separately names three symptoms of one cause
    // and buries it. The <svg> itself is checked like any other element.
    if (el.ownerSVGElement) continue;

    // Who contains this, and is that containment a decision or a last resort?
    //
    // Wide content living in its own horizontal scroller is the correct
    // pattern: a table or an ASCII block that cannot reflow scrolls inside its
    // container while the page does not.
    //
    // A clipping ancestor that is NOT the page shell is also a decision. The
    // glow on /what-is-prompt-injection is 256px translated half its width past
    // its section's right edge, and that section carries overflow-hidden — the
    // author bounded it deliberately and it never reaches the viewport. An
    // earlier version of this check reported it, having read the geometric box
    // and ignored what clips it.
    //
    // <main>'s overflow-x-clip (decision #22) is the opposite: the shell's last
    // resort, cutting whatever ran past it. That is precisely the failure this
    // exists to find, so being clipped by <main> excuses nothing.
    //
    // Geometry alone cannot tell decoration from lost text — both are boxes
    // past an edge. The structural question can: is something narrower than the
    // page already holding it?
    let a = el.parentElement;
    let contained = false;
    while (a && a !== document.body) {
      const ox = getComputedStyle(a).overflowX;
      const scrolls = ox === "auto" || ox === "scroll";
      const clips = (ox === "hidden" || ox === "clip") && a.tagName !== "MAIN";
      if (scrolls || clips) {
        contained = true;
        break;
      }
      a = a.parentElement;
    }
    if (contained) continue;

    // Only the outermost offender in a subtree. A container that overruns drags
    // every descendant with it, and listing all of them says the same thing
    // many times.
    if (reported.some((r) => r.contains(el))) continue;
    reported.push(el);

    culprits.push(
      `<${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 60)}"> right=${b.right.toFixed(0)} width=${b.width.toFixed(0)} (viewport ${limit})`
    );
    if (culprits.length >= 3) break;
  }

  const scrolls = de.scrollWidth > limit + 1;

  // ONE FINDING PER THING FOUND, IN AN ARRAY, LIKE EVERY OTHER PROBE.
  //
  // This used to return a joined string, and walk.js iterated it character by
  // character: 98 findings, every `detail` undefined, the culprit never named.
  // See the contract note on `record` in walk.js for what that cost.
  //
  // The two halves are separate findings rather than one sentence because they
  // are separate observations. An element past the edge names a box; a document
  // that scrolls sideways says the page as a whole is wider than its viewport
  // and can be true with no single element over — which is exactly the case
  // that reported nothing readable.
  const out = [];
  for (const c of culprits) out.push({ detail: `renders past the viewport: ${c}` });
  if (scrolls) {
    out.push({
      detail: `document scrolls sideways: scrollWidth ${de.scrollWidth} > clientWidth ${limit}`,
    });
  }
  return out;
}
// ---------------------------------------------------------------------------

// The pill's radius and the floor under every touch target, both read off the
// rendered control.
//
// Radius is asserted on .btn and .btn-quiet only: the hamburger and the menu
// close are icon buttons and square by design. The touch floor applies to
// anything a finger has to hit.
//
// Invisible controls are skipped rather than failed — the closed menu overlay
// holds nineteen links at zero size, and they are inert while it is closed.
function measureControlsInPage({ radius, minTarget }) {
  const out = [];
  for (const [cls, expected] of Object.entries(radius)) {
    for (const el of document.querySelectorAll("." + cls)) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const actual = parseFloat(getComputedStyle(el).borderTopLeftRadius);
      if (Math.abs(actual - expected) <= 0.5) continue;
      const label = el.textContent.trim().replace(/\s+/g, " ").slice(0, 32);
      out.push({ detail: `"${label}" (.${cls}) — border-radius ${actual}px, expected ${expected}px` });
    }
  }
  // PLAIN ANCHORS IN THE CHROME ARE MEASURED TOO. This read `a.btn` and the
  // form controls only, so the locale switcher's entries — 12px of text on a
  // line-height of 1, no padding — and the section rail's 24px rows were never
  // put in front of the floor. Twelve pixels was green. Prose links stay out:
  // an inline link is WCAG 2.5.8's inline exception, and its height is the
  // line's. Chrome links are not inline; they are the controls a thumb aims at.
  const touchable =
    "a.btn, .btn-quiet, button, input, select, textarea, summary, " +
    "nav a, footer a, .locale-switcher a, [data-section-index] a";
  for (const el of document.querySelectorAll(touchable)) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.width >= minTarget && rect.height >= minTarget) continue;
    const label = el.textContent.trim().replace(/\s+/g, " ").slice(0, 32) || el.tagName.toLowerCase();
    out.push({
      detail: `"${label}" — ${Math.round(rect.width)}x${Math.round(rect.height)}px, floor is ${minTarget}`,
    });
  }
  return out;
}

// THE HOME PAGE'S CALL TO ACTION HAS TO BE ON THE FIRST SCREEN.
//
// The home page is a statement, not a doorway: it carries one claim and one
// control, and a control the reader has to scroll to find is not on the page as
// far as most of them are concerned.
//
// WHY THIS WAS INVISIBLE UNTIL NOW, which is the more useful half. Every other
// probe in this file runs at `height: 900`, the same 900 for all eight widths —
// so the gate has never once looked at a viewport shorter than a laptop. On a
// 900px window the button cleared the fold by 99px and there was nothing to
// see. Measured on real phone heights it cleared 375x812 by 11px and missed
// 375x667 entirely. This probe is the first thing here that varies height.
//
// THE HEIGHTS ARE THE ONES THIS SITE ACTUALLY PASSES, and that is a deliberate
// limit rather than a claim. 375x812, 390x844 and 412x915 are the common modern
// phones. 375x667 (SE, 2022) and 320x568 (SE, 2016) DO NOT FIT and were not
// squeezed into fitting: getting there measured out at 15–67px per locale and
// would have taken the hero's top padding from 112px to 32px, which buys the
// button a place on the screen by making the statement it sits under
// unreadable. Japanese is the binding case in every measurement — the same
// copy wraps to more lines.
function measureFoldInPage({ homePaths }) {
  const path = location.pathname.replace(/\/$/, "") || "/";
  if (!homePaths.includes(path)) return [];
  const cta = document.querySelector("main .btn");
  if (!cta) return [{ detail: "no call to action found in main" }];
  // Back to the top before measuring. The walk loads each route once and
  // resizes the viewport around it, so an earlier probe's scroll position
  // survives into this one — and "is it on the first screen" is a question
  // about the top of the document, not about wherever the page happens to be
  // sitting. Measured against a stale scrollY this reported every locale as
  // failing while a fresh load of the same page passed by 15–49px.
  window.scrollTo(0, 0);
  const bottom = cta.getBoundingClientRect().bottom;
  if (bottom <= window.innerHeight) return [];
  const label = cta.textContent.trim().replace(/\s+/g, " ").slice(0, 24);
  return [
    {
      detail: `"${label}" ends ${Math.round(bottom)}px down a ${window.innerHeight}px screen — ${Math.round(bottom - window.innerHeight)}px below the fold`,
    },
  ];
}

// NO WORD SITS ON THE HERO ART (decision 189).
//
// The art is an <img>, so the contrast audit, which reads ancestors' painted
// backgrounds, cannot see it at all. Everything bright in it lies inside the
// image's inscribed circle (its mask fades to nothing at the edge), so the
// guarantee is geometric: no text box may cross that circle at any width.
function measureArtClearInPage() {
  const art = document.querySelector(".hero-art img");
  if (!art) return [];
  const a = art.getBoundingClientRect();
  if (!a.width) return [];
  const cx = a.left + a.width / 2;
  const cy = a.top + a.height / 2;
  const r = Math.min(a.width, a.height) / 2;
  const out = [];
  const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    range.selectNodeContents(n);
    for (const b of range.getClientRects()) {
      const nx = Math.max(b.left, Math.min(cx, b.right));
      const ny = Math.max(b.top, Math.min(cy, b.bottom));
      if (Math.hypot(nx - cx, ny - cy) >= r) continue;
      out.push({ detail: `"${n.textContent.trim().slice(0, 24)}" crosses the hero art's circle (${Math.round(r - Math.hypot(nx - cx, ny - cy))}px inside)` });
      break;
    }
  }
  return out;
}

// THE FIRST PARAGRAPH IS ON THE FIRST SCREEN.
//
// A page that is nothing but sentences must show one before the reader
// scrolls. Measured before this existed: on a 375×812 phone the first
// paragraph of /what-is-mcp sat at y=1,324 and /geo-guide's at y=1,421 — a
// full-screen hero holding a title, then a 96px cover, then the text. The
// fold probe above asks this of the home page's button; this asks it of every
// route's first paragraph, at the phone heights the fold probe already uses.
// Ran against the old build first: 100 of 100 routes red, 812px screen.
// ONE NAMED EXEMPTION: the slide deck. /claude-skills-guide is a run of
// screen-height slides by design (its own stylesheet, DESIGN.md「沒有東西檢查
// 的事」), and its first slide is a title card. Named by the class the deck
// hangs its whole stylesheet on, not pattern-matched, so a second exemption
// cannot arrive without being written here.
const DECK_ROOT = ".skills-guide-body";

function measureFirstParagraphInPage({ deckRoot }) {
  window.scrollTo(0, 0);
  if (document.querySelector(deckRoot)) return [];
  // Body text, not the hero's own lead line: every long-form hero carries a
  // one-sentence summary inside the band, and that sentence sat on the first
  // screen while the article started 1.6 screens down. The band is chrome
  // around the title; the first paragraph outside it is where reading begins.
  // The band's FIRST paragraph is the summary; a second one in there is prose
  // (the about page tells the τ story in its hero) and counts.
  const inBand = new Set();
  // Reading is a paragraph, a list item, a quote or a definition — not a
  // heading, and not a label in a card.
  // Own text, not descendants': a <div> that wraps a whole section has a
  // huge textContent and no reading of its own; a <div> that holds a line of
  // dialogue does. The prompt-injection page tells its story in such divs.
  // Only a <div> is read by its own text. A <p> is prose however many inline
  // spans it holds: the home page's lead is cut into nowrap spans, its own
  // text came to 12 characters, and the probe skipped it and measured the
  // services section instead.
  const own = (el) =>
    el.tagName !== "DIV"
      ? el.textContent.trim()
      : [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
  const p = [...document.querySelectorAll("main :is(p, li, blockquote, dd, td, figcaption, div)")].find((el) => {
    if (own(el).length < 20 || el.getBoundingClientRect().height === 0) return false;
    const band = el.closest(".band");
    if (!band) return true;
    if (inBand.has(band)) return true;
    inBand.add(band);
    return false;
  });
  // A page that IS its band — the home page, 404, /building — has nothing to
  // scroll to and passes; the fold probe covers the home page's button.
  if (!p) return [];
  // "Starts on the first screen": the paragraph's first line is visible
  // without scrolling. Not the whole paragraph — a long one may run past.
  const top = p.getBoundingClientRect().top;
  if (top < window.innerHeight) return [];
  return [{ detail: `first paragraph starts ${Math.round(top)}px down a ${window.innerHeight}px screen — the reader scrolls ${(top / window.innerHeight).toFixed(1)} screens before the first sentence` }];
}

// The reading measure, taken at the widest viewport only.
//
// Container widths grow monotonically with the viewport, so the widest pass is
// the worst case — measuring at all eight would report the same paragraph eight
// times and hide how many distinct ones are actually over.
//
// `ch` is the advance of "0" in the element's OWN computed font, which is what
// makes this a character count at every type size rather than a pixel width
// wearing one. That distinction is the whole reason this check exists: issue
// #147 happened because collapsing body from 17px to 16px left every container
// exactly as wide and put more characters on each line, and /pqc-migration
// drifted from 70.8ch to 85.2ch without a single template changing.
//
// TABLE CELLS ARE EXCLUDED BY SELECTOR, deliberately. A cell's width is a column
// decision taken across every row, and capping one cell would break the column
// rather than help anyone. Measured before excluding them — the widest cell on
// the site is 46.8ch, inside the limit anyway.
function measureReadingInPage({ byLocale, fallbackCh, tolerance, minChars }) {
  const maxCh = (byLocale[document.documentElement.lang] || fallbackCh) + tolerance;
  const out = [];
  for (const el of document.querySelectorAll("main p, main li")) {
    const text = el.textContent.trim();
    if (text.length < minChars) continue;
    // THE BROWSER IS ASKED FOR ch DIRECTLY rather than measured with a glyph.
    //
    // Two earlier versions got this wrong in two different ways. The first
    // copied `getComputedStyle(el).font` onto a span parked on <body>; the
    // shorthand drops the family list, so the span fell back to another face.
    // The second appended the span inside the element to inherit the font
    // correctly — and then measured a single "0" that carried the element's
    // `letter-spacing: -0.022em`, which the ch unit does not include. It
    // reported 70.4ch for a paragraph CSS had capped at exactly 68ch.
    //
    // `width: 1ch` has no such gap: it is the unit itself, resolved by the same
    // engine that resolves the max-width being checked.
    const probe = document.createElement("span");
    probe.style.cssText =
      "position:absolute;visibility:hidden;display:block;width:1ch;height:0";
    el.appendChild(probe);
    const zero = probe.getBoundingClientRect().width;
    probe.remove();
    if (!zero) continue;
    const ch = el.getBoundingClientRect().width / zero;
    if (ch <= maxCh) continue;
    out.push({
      detail: `"${text.replace(/\s+/g, " ").slice(0, 40)}" runs ${Math.round(ch * 10) / 10}ch, limit is ${maxCh - 0.5} (${el.className.slice(0, 48)})`,
    });
  }
  return out;
}

async function main() {
  const viewports = WIDTHS.map((width) => ({ name: `${width}px`, width, height: 900 }));

  const { findings, stats } = await walk({
    paths: PATHS,
    viewports,
    probes: [
      { name: "overflow", inPage: measureOverflowInPage },
      {
        name: "control",
        inPage: measureControlsInPage,
        args: { radius: BUTTON_RADIUS_PX, minTarget: TOUCH_TARGET_MIN_PX },
        settle: false,
      },
      {
        name: "measure",
        inPage: measureReadingInPage,
        args: {
          byLocale: Object.fromEntries(LOCALES.map((l) => [l.tag, measureFor(l.tag)])),
          fallbackCh: MEASURE_MAX_CH,
          tolerance: MEASURE_TOLERANCE_CH,
          minChars: MEASURE_MIN_CHARS,
        },
        // Container widths grow monotonically with the viewport, so the widest
        // pass is the worst case; measuring at all eight would report the same
        // paragraph eight times.
        viewports: "widest",
        settle: false,
      },
      {
        name: "first-paragraph",
        inPage: measureFirstParagraphInPage,
        args: { deckRoot: DECK_ROOT },
        viewports: PHONE_VIEWPORTS,
        reload: true,
        settle: false,
      },
      {
        name: "art-clear",
        inPage: measureArtClearInPage,
        paths: LOCALES.map((l) => `/${l.tag}`),
        settle: false,
      },
      {
        name: "fold",
        inPage: measureFoldInPage,
        args: { homePaths: LOCALES.map((l) => `/${l.tag}`) },
        // Only the five home pages, declared to the walk rather than decided
        // inside the probe: `reload` fires before the probe body, so a probe
        // that returns [] early has already paid for the navigation.
        paths: LOCALES.map((l) => `/${l.tag}`),
        // The only probe here that varies HEIGHT. See the comment on
        // measureFoldInPage for why these three and not 375x667 or 320x568.
        viewports: PHONE_VIEWPORTS,
        // AND THE ONLY ONE THAT RELOADS. The walk's whole economy is that a
        // resize costs a reflow rather than a navigation, and for every other
        // probe here that is true. It is not true for `.band`, which is sized in
        // `svh`: resized from 900 to 812 the band kept computing its height from
        // 900, and `justify-content: center` then pushed the hero down by
        // exactly (900-812)/2 = 44px. Measured, not deduced — every locale came
        // out 44px worse under the walk than under a fresh load of the same page
        // at the same size. A viewport-relative unit has to be measured on a
        // viewport that was that size when the page loaded.
        reload: true,
        settle: false,
      },
    ],
  });

  const failures = findings.map((f) => ({
    kind: f.probe,
    where: `${f.path} @ ${f.viewport}`,
    detail: f.detail,
  }));

  const combos = `${stats.paths} paths x ${stats.viewports} widths: ${WIDTHS.join(", ")}`;
  console.log(`\n${stats.paths * stats.viewports} route/width combinations checked for horizontal overflow (${combos})`);
  console.log(`${stats.paths * stats.viewports} checked for pill radius and ${TOUCH_TARGET_MIN_PX}px touch targets`);
  const limits = LOCALES.map((l) => `${l.tag} ${measureFor(l.tag)}ch`).join(", ");
  console.log(`${stats.paths} routes checked for a reading measure (${limits}; widest viewport only)`);
  const heights = PHONE_VIEWPORTS.map((v) => v.name).join(", ");
  const homes = LOCALES.filter((l) => PATHS.includes(`/${l.tag}`)).length;
  console.log(`${homes} home pages checked for a call to action on the first screen (${heights})`);
  console.log(`${homes} home pages checked for text clear of the hero art (${WIDTHS.join(", ")})`);
  console.log(`${stats.paths} routes checked for a first paragraph on the first screen (${heights})`);

  // Sampling is stated rather than implied. A run that quietly narrowed its own
  // scope would report green on ground it never covered.
  const narrowed =
    WIDTHS.length !== DEFAULT_WIDTHS.length || WIDTHS.some((w, i) => w !== DEFAULT_WIDTHS[i]);
  if (narrowed) {
    console.log(`  NARROWED by GEOMETRY_WIDTHS — the default set is ${DEFAULT_WIDTHS.join(", ")}`);
  }

  if (SHARD) {
    console.log(`  SHARD ${SHARD.index}/${SHARD.total} — ${PATHS.length} of ${DEFAULT_PATHS.length} routes; the other shards cover the rest`);
  }

  const enforced = failures.filter((f) => CHECKS[f.kind].enabled);
  const pending = failures.filter((f) => !CHECKS[f.kind].enabled);

  for (const [kind, cfg] of Object.entries(CHECKS)) {
    if (cfg.enabled) continue;
    const n = pending.filter((f) => f.kind === kind).length;
    console.log(`\n  not yet enforced — ${kind}: ${cfg.turnedOnBy} (${n} finding(s) today)`);
    for (const f of pending.filter((x) => x.kind === kind)) {
      console.log(`      ${f.where}`);
      console.log(`          ${f.detail}`);
    }
  }

  if (enforced.length) {
    console.log(`\n${enforced.length} geometry failure(s):\n`);
    for (const f of enforced) {
      console.log(`  [${f.kind}] ${f.where}`);
      console.log(`      ${f.detail}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log("\n0 failing");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
