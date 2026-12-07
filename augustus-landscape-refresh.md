# Weekly refresh — Augustus Competitive Landscape

Procedure for the weekly Routine that keeps the Augustus competitive landscape
dashboard current. Each firing starts a fresh session, so this file is the
memory: read it first, follow it, and improve it when you learn something.

## The three outputs

Every refresh updates all three. They are the same content in different places,
and leaving one stale is the main way this goes wrong.

| Output | Where | Note |
|---|---|---|
| Live artifact | https://claude.ai/code/artifact/9d2bf9d0-bcfb-4bcc-968f-6ead3bcb24f0 | Republish to this URL so the shared link never changes |
| Egnyte copy | `/Shared/Research/02. Private Companies/01. Portfolio Companies/Augustus/07. Competitors/augustuscompetitivelandscape.html` | This is `Y:\02. Private Companies\…` on the mapped drive — `Y:` is `/Shared/Research` |
| Repo | dated branch + draft PR in `vwmak/tigerglobal` | The reviewable diff |

**Source:** `augustus-competitive-landscape.html` (artifact fragment — no doctype/head)
**Standalone:** `augustus-competitive-landscape-standalone.html` (generated, never hand-edited)
**Build:** `python3 build-standalone.py augustus-competitive-landscape.html`

## What Augustus is, in one paragraph

A Tiger Global portfolio company building a clearing bank on a stablecoin- and
AI-native core: it wants to collapse the correspondent chain so a foreign or
underbanked financial institution can clear USD on a single regulated balance
sheet, 24/7. Live euro clearing today on the legacy Ivy rails (Kraken, Bitpanda,
KuCoin); OCC conditional approval for a full-service national bank in May 2026;
USD clearing not yet at scale. The dashboard exists to answer one question:
**who else is selling this, and how far along are they?**

## The data model

All content lives in three JS objects near the top of the `<script>` block.
Nothing else needs touching for a content refresh.

| Object | Keyed by | Holds |
|---|---|---|
| `DATA` | array of entries | scores, one-liner, evidence prose, `news`, `charter`, `label` |
| `METRICS` | competitor `id` | `pos` (positioning summary) and `rows` (key metrics) |
| `CHARTERS` | competitor `id` | charter instrument, approval stage, dates — challengers only |

Scores are `traction`, `tech` and `overlap`, each 0–10; the rubric is stated in
the "How to read the scores" section of the page and must keep matching whatever
you do. `coverage` is `deep` / `partial` / `none` — the depth of Tiger's own
files, not a public-data judgement.

## Each week

1. **Sweep for new evidence.** In rough order of value:
   - `mcp__Tiger-Research__*` — `ask_cortex` for internal files (Egnyte, email,
     OneNote), `search_alphasense` for broker research, `ask_third_party_research`
     for Substack and boutique research (this is the tool that covers
     51insights/Artemis/Fintech Blueprint — there is no separate
     `ask_email_reports`), and `ask_expert_transcripts` for the OpenReserve
     standing item. These are async: poll `get_job_result` /
     `get_cortex_result`.
   - `mcp__InsiderScore__pressrelease_headlines` for the listed names —
     JPM, C, HSBC, BK, DB, CRCL, COIN, MA, V — when attached. This has
     repeatedly been the highest-yield source; Citi's 24/7 clearing launch
     surfaced here first. As of Sep 2026 this tool is not attached to the
     session, so `WebSearch` and `search_alphasense` carried the press-release
     sweep instead — check for it explicitly rather than assuming it's there.
   - `WebSearch` for the private companies, which the paid sources cover poorly.
   - `mcp__Tiger-Research__ask_news` (licensed news feed, from 5 Oct 2026 onward) — added
     23 Nov and the best substitute yet for the missing InsiderScore press-release sweep.
     Run it in parallel with AlphaSense: on 23 Nov it caught Standard Bank × Kinexys, the
     Custodia cert denial, DBS × Circle and MoonPay's charter filing, none of which
     AlphaSense returned. Took ~4 min.
2. **Update only what the evidence moves.** A new datapoint usually changes a
   metric row or adds a headline. Re-score only when something material shifts —
   a product going live, a charter stage changing, a funding round closing — and
   say so in the commit message.
3. **Add or retire competitors.** New OCC charters and new consortia are the two
   recurring sources of additions. Retire an entry only if the company is gone
   or the overlap has genuinely lapsed, never to tidy the list.
4. **Rebuild the standalone**, then verify (see below).
5. **Publish** to the existing artifact URL, so the shared link keeps working:
   `action: "read"` it first (a publish to an artifact the session has not read
   is refused), then publish with `url` set and `favicon` omitted.
6. **Upload the standalone build to Egnyte**, to the exact path in the table
   above, with `mcp__Egnyte__upload_file`. Two things matter here:
   - Use the **standalone** file, never the artifact fragment. The fragment has
     no doctype or `<head>` and will not render correctly opened off a drive.
   - Keep the filename **exactly** `augustuscompetitivelandscape.html` (no
     separators — that is how it was first saved). Uploading to the same path
     adds a new **version**; changing the name creates a duplicate and the team
     loses version history. Do not move older copies into `_Archive` — Egnyte
     versioning already keeps them.
   If the Egnyte tools are not attached to the session, say so in the report and
   deliver the file with `SendUserFile` so it can be dropped in by hand. Never
   report the Egnyte copy as updated when it was not.
7. **Commit on a dated branch** named `claude/augustus-landscape-refresh-YYYY-MM-DD`
   and open a **draft** PR. Pick the base carefully — this is the one thing that
   has gone consistently wrong:
   - Branch off **whichever ref already contains `augustus-competitive-landscape.html`**.
     Check the default branch first; if the dashboard is not there yet, branch off
     the newest existing `claude/augustus-landscape-refresh-*` branch instead, and
     set that same branch as the PR's base.
   - Branching off a base that lacks the dashboard makes the whole file read as
     new, so the PR shows ~3,000 added lines instead of the week's actual delta.
   - Never push to `claude/correspondent-banking-competitors-78tsyr`; that branch
     belongs to the original PR.
   - If a session is handed a pre-named branch, reset it to that base
     (`git checkout -B <branch> origin/<newest refresh branch>`) before editing.
   If you find more than two open refresh PRs stacked up, say so in the report.
8. **Report only what changed.** If a week produced nothing material, say that
   in one line and stop. A refresh with no findings is a valid outcome; padding
   it is not.

## Verification before publishing

Run these against the standalone file with Playwright
(`executablePath: '/opt/pw-browsers/chromium'`; never run `playwright install`):

- no `pageerror` events, in both `colorScheme: 'light'` and `'dark'`
- every `DATA` entry renders a row, a bar and a mark, and clicking its row
  loads a dossier with metrics and a positioning summary
- **no label collisions** — test matrix labels against each other *and* against
  the marks. Two rivals landing on the same `tech` score is the usual cause;
  fix by flipping one `label.anchor` and the sign of `label.dx`.
- **no clipped text** — compare `scrollWidth` to `clientWidth` on the news dates
  and any fixed-width track
- `document.documentElement.scrollWidth` does not exceed the viewport at 1340px
  and 760px
- legend glyph boxes all measure 15×15, independent of label length

Measure the DOM rather than eyeballing screenshots. Every layout bug in this
page's history was found by measurement and missed by looking.

## Things already learned the hard way

- **The matrix is crowded along tech = 7.0, and Citi is now boxed in there.**
  At traction 8.5 / tech 7.0 Citi has `bvnk` (8.0, 7.0) immediately left and
  `visa` + `coinbase` (both 9.0, 7.0) immediately right, so both horizontal
  label placements collide with a mark. The working placement is centred
  *below* the mark: `label: { dx: 0, dy: 24, anchor: "middle" }`. `text-anchor`
  is passed straight through to the SVG, so `"middle"` is legal even though the
  other entries only use `start` / `end` — reach for it when an entry has
  neighbours on both sides.
- **`visa` and `coinbase` sit on exactly the same coordinates** (9.0, 7.0) and
  are both "network" triangles, so one mark hides the other and only one is
  clickable on the chart. Both remain reachable from the table and the overlap
  bars, and selecting either from the table renders its label, so this is
  cosmetic. Do **not** "fix" it by nudging a score — that fabricates evidence.
  If it ever needs a real fix, the honest one is a small deterministic jitter in
  the renderer for exact-duplicate coordinates, applied to the mark only.
- **Marks are sized for equal ink, not equal bounding box.** A square fills its
  box; a triangle fills about half of it. The ratios `SQ`, `TRI_W`, `TRI_H`,
  `DIA` were solved by rasterising each glyph and counting opaque pixels. If a
  shape needs resizing, re-solve — do not nudge coordinates.
- **Scope CSS to `#matrix`, never bare `svg`.** A global `svg { width: 100% }`
  once stretched every legend glyph to fill its flex line, making glyph size
  depend on the length of the adjacent label.
- **`display: block` on bar fills.** Inline spans ignore width, so a percentage
  width silently renders nothing.
- **Chart colour is a single-hue ordinal blue ramp**, validated for lightness
  monotonicity and surface contrast in both themes. Institution type carries a
  redundant shape encoding so identity is never colour-alone. Do not introduce
  new hues; the copper accent is UI chrome and never a data colour.
- **The $1.79tn "record adjusted stablecoin volume" figure is Visa Onchain
  Analytics measuring the whole market**, not Circle's own volume. It is
  routinely misattributed.
- **Column's revenue has two readings** — ~$500m internal, $291m annualised
  public. Show both; do not silently pick one.
- **Open questions worth chasing:** OpenReserve has the highest overlap on the
  board and zero internal coverage, so an expert call there is the standing
  first action. The 5 Oct sweep quantified the gap rather than closing it:
  "OpenReserve" appears in exactly 2 Egnyte documents — both of them prior
  versions of this dashboard — and 0 emails, 0 attachments, 0 OneNote pages,
  and `ask_expert_transcripts` found no call naming it across Tegus, Third
  Bridge, Guidepoint and AlphaSense. There is no shortcut through the paid
  corpora; it needs a commissioned call. Lorum's valuation and OpenReserve's
  are both undisclosed.
- **Possible addition awaiting a human call: Kredete.** The 5 Oct `ask_cortex`
  sweep surfaced two in-window Tiger files (both 26 Sep 2026) under
  `/Shared/Research/02. Private Companies/02. Projects/Kredete/01. Company Data & Presentations/`
  — `2_ Kredete Series B Memo.pdf` and `10_ The $25 Trillion Market.pdf` —
  describing AI-native stablecoin cross-border payments infrastructure, the
  2011–2022 correspondent-banking decline, and **a proposed US trust bank
  charter**. That is adjacent enough to belong on this board, but Kredete reads
  as a remittance-corridor business rather than an FI clearing provider, and it
  is a Tiger project company. Left off deliberately pending a human decision —
  do not add it on a routine refresh without reading both memos first.
- **Reading the live artifact returns a rendered page, not the raw fragment.**
  `Artifact` `action: "read"` wraps the source in a host-injected
  `<!doctype html><html><head>…</head><body>` / `</body></html>` shell before
  handing it back. Strip that wrapper (keep everything from `<title>` onward,
  drop the trailing `</body></html>`) before treating the saved file as
  `augustus-competitive-landscape.html` — otherwise `build-standalone.py`
  refuses it as "already looks like a full document."
- **Check whether the repo actually has the base files before editing.** The
  PR that first added this dashboard (`vwmak/tigerglobal#4`, branch
  `claude/correspondent-banking-competitors-78tsyr`) can sit open and unmerged
  indefinitely — `main` will have none of `augustus-competitive-landscape.html`,
  `augustus-landscape-refresh.md` or `build-standalone.py` until it merges. If
  `main` is missing them, don't rebuild from scratch: pull the current content
  from the live artifact (the most up to date source, since prior refreshes
  publish there even in weeks the repo step didn't land) and branch off `main`
  fresh rather than stacking on the unmerged branch. Flag the still-open PR in
  the report so a human can decide whether to merge #4 or let this week's PR
  supersede it. As of 28 Sep 2026, PR #4 and PR #5 (`claude/augustus-landscape-refresh-2026-09-21`)
  are both still open, unmerged and based off the same stale `main` — a human
  should pick one lineage (merge #4 first, then rebase the refreshes on top,
  or close the earlier ones once a later PR supersedes them) before this
  backlog of open PRs grows further.
- **Where the base files actually live (confirmed 5 Oct 2026).** `main` still has
  only `README.md`, `index.html` and `partnership-reach.html`. Every refresh's
  file set lives on its own dated branch, each a single commit on top of the same
  `main` head. So the fastest correct start is:
  `git fetch origin main claude/augustus-landscape-refresh-<latest>` →
  `git checkout -B claude/augustus-landscape-refresh-<today> origin/main` →
  `git checkout origin/claude/augustus-landscape-refresh-<latest> -- augustus-competitive-landscape.html augustus-competitive-landscape-standalone.html augustus-landscape-refresh.md build-standalone.py`.
  That branches off `main` as required while still inheriting last week's content.
  **Cross-check it against the live artifact before editing** — on 5 Oct the
  09-28 branch's fragment was byte-for-byte identical to the published artifact
  (strip the injected `<!doctype …><head>…` wrapper and the trailing
  `</body></html>`, then compare), which confirms the branch is the true source
  and saves rebuilding from the rendered page. If they ever diverge, the artifact
  wins, per the note above.
- **The open-PR backlog is still growing.** As of 5 Oct, PR #4, PR #5 (09-21),
  the 09-28 PR and now this week's are all open against the same stale `main`.
  Each new refresh branches off `main`, so they do not stack — but nothing is
  reaching `main` either. This needs a human to merge one lineage and close the
  rest; keep flagging it every week until someone does.
- **Playwright's `chromium` executable is pre-installed but the `playwright`
  npm package is not in the repo's `node_modules`.** As of 5 Oct 2026 it
  resolves from `/opt/node-tools/node_modules` and plain `node script.js` finds
  it with no `NODE_PATH` at all; `NODE_PATH=/opt/node-tools/node_modules` is the
  safe explicit form. Confirm with
  `node -e "console.log(require.resolve('playwright'))"` rather than trusting a
  hard-coded path — it has already moved once. Never `npm install` playwright
  into the repo.
- **Two verification checks that will fail on a correct page if written naively.**
  Both cost a cycle on 5 Oct:
  - `#matrix .mark` count is `DATA.length + 1`, because the Augustus baseline
    diamond is a mark too. Assert `marks === rows + 1`, not `marks === rows`.
  - The Google Fonts stylesheet cannot be fetched in the sandbox, so Chromium
    logs a **console** error (`ERR_CERT_AUTHORITY_INVALID` / "Failed to load
    resource"). That is an environment artifact and not a `pageerror`. Listen to
    `pageerror` for the pass/fail gate and bucket resource-load console errors
    separately, or every run fails for the wrong reason.
- **`ask_third_party_research` can stall on the same `current_activity` for
  several poll cycles** (seen this week stuck on "Probing tokenized-deposit
  and TCH settlement passages" through repeated polls). It is not necessarily
  dead — but if it doesn't advance after ~10 polls, fall back to WebSearch for
  the Substack-tracked names (51insights, Artemis, Fintech Blueprint, Fintech
  Brainfood, Payments in Full) rather than waiting indefinitely.
- **InsiderScore remains unattached as of 5 Oct 2026**, fourth week running —
  check for it explicitly each week rather than assuming it's back. The footer's
  news-layer paragraph now says so explicitly, and attributes the press-release
  sweep to AlphaSense; keep that honest if the tool comes back.
- **A failed MCP connection is not a missing tool.** On 5 Oct the Egnyte server
  came back `CONNECT_TIMEOUT` on the first `ToolSearch`, then connected a few
  calls later and `mcp__Egnyte__upload_file` worked normally. If a server times
  out, search again after doing other work before falling back to `SendUserFile`.
- **Check the issuer's own press release before scoring a partnership.** The
  28 Sep Citi–Coinbase tie-up was logged last week as "design phase, not live at
  scale" on the strength of Banking Dive / CryptoTimes write-ups. Citi's own
  release says it launched *in production* in the US, bundling Coinbase Virtual
  Accounts on Citi's Virtual Account Wallet, merchant stablecoin acceptance via
  Spring by Citi with Citi as bank of record, and 24/7 USD Clearing plus Token
  Services underneath. That is a two-notch difference in what the evidence
  supports, and it cost a week. Secondary trade press systematically softens
  launch language — go to the filing or the company newsroom via
  `search_alphasense` before moving or withholding a score.
- **A same-day announcement can land right at the refresh's own cutoff.** The
  Citi × Coinbase stablecoin-checkout tie-up was announced 28 Sep 2026, the
  same date as this refresh — worth catching, but explicitly a design-phase
  collaboration ("not a claim that institutional stablecoin settlement is
  already live at scale"), so it went into the news feed and evidence text
  without moving Citi's scores. Don't let a same-day press release read as
  more settled than the source actually says.

- **When scripting an insert into a `METRICS` `rows` array, insert *before* the
  closing `]` line or check for a trailing comma.** On 19 Oct a row appended after
  `visa`'s last row (which has no trailing comma) produced a one-off
  `pageerror: Cannot read properties of undefined (reading '0')` in all four
  light/dark x 1340/760 runs. Compare against the previous week's standalone
  (`git show origin/<branch>:augustus-competitive-landscape-standalone.html`) to
  tell a regression from an environment artifact — the old build had 0 errors.
- **Do not `git stash` / `checkout` the standalone mid-run** — it is a generated file;
  just re-run `build-standalone.py`.
- **Quiet-week pattern (19 Oct):** the week's launches (Visa Direct stablecoin
  prefunding to production 15 Oct, Mastercard x BVNK Global Money Platform 15 Oct,
  HSBC TDS to the Middle East 6 Oct, Coinbase x Marqeta 16 Oct) were all network-side
  and priced in, so they went to news and metrics only. `ask_cortex` found only
  mention-level hits; WebSearch returned little dated after 5 Oct — AlphaSense
  `auto` mode was the productive source.

- **Sandbox quirks (2 Nov).** Foreground `sleep` is blocked; run waits as
  `sleep N` with `run_in_background`, or just poll the job tools between other
  work. `ask_cortex` took ~5 min, AlphaSense `auto` ~3 min, `ask_third_party_research`
  was still pending after 10+ minutes (51insights silent since 4 Sep).
- **OpenReserve coverage moved none → partial (2 Nov).** Cortex surfaced
  `.../Augustus/05. Market Data and Industry Analysis/Augustus_AI-Native_Bank_Comp_Set.html`
  (28 Oct 2026): a desk-built comp set (PitchBook, OCC/FDIC decisions, press) on
  Augustus, Erebor, OpenReserve, Lorum, Catena and Agora. Read it before touching
  those entries. It corrects the seed to $24.0m closed 10 Jun at $72m post, and reads
  OpenReserve as US-domestic / BaaS-led, which tensions with overlap 9 — held for a
  human decision. Still no expert or customer call; the only corpus mention is a
  9 Jul Kraken Bank call where the expert had not met the team.
- **Possible additions awaiting a human call: Agora and Catena Labs.** Both won
  OCC preliminary conditional *trust* charters on 18 Sep 2026 (CD #1393 / #1392,
  $10m Tier 1). The comp set calls them adjacent — more likely customers or
  partners than FI-clearing rivals — so they were not added.
- **Verify "final approval" language against the OCC/company release.** Ripple's
  26 Oct final approval is for a *trust* charter (no deposits, no loans): charter
  field updated, scores held.
- **Verify launch claims that come back from one research note.** AlphaSense
  attributed HSBC RedCoin and Ripple's final approval to HSBC research notes;
  both checked out on public sources, but only after a WebSearch.
- **Quiet-week pattern (2 Nov):** JPMD on Ethereum mainnet (19 Oct), Citi x Arab Bank
  (21 Oct), OCC GENIUS final rule (21 Oct, effective 18 Jan 2027), HSBC RedCoin retail
  (23 Oct), Visa $25bn annualised stablecoin settlement (29 Oct). No scores moved.

- **Egnyte upload pitfalls (2 Nov).** `upload_file` writes a new version immediately, so
  never call it with placeholder content "to test" — it becomes the version the team
  opens. The `get_upload_url` + curl route fails in the sandbox (egress proxy refuses
  `tigerglobal.egnyte.com`), so the only route is `upload_file` with the full file inline
  (139KB is fine). Verify with `list_filesystem_by_path`: the `size` and `checksum`
  (sha512) must equal `wc -c` / `sha512sum` of the standalone. `get_file_content` strips
  HTML tags and is useless for verifying.
- **Third-party corpus (2 Nov).** 51insights silent since 4 Sep; Fintech Brainfood is not
  in the corpus at all; Artemis posted nothing relevant. Payments in Full, Fintech Business
  Weekly and Fintech Blueprint carried the charter / tokenized-deposit thread. Nothing in
  the window on Swift ledger, Column, Lorum or OpenReserve.
- **Artifact publish needs a view first.** The first publish is refused and returns a diff
  against live; resend the same content in a second call and it goes through.

- **9 Nov: branch base.** `main` still lacks the dashboard and the 2 Nov work lives on
  `claude/determined-einstein-dquvwg` (not a `refresh-*` name), so 9 Nov branched off that.
  Coinbase went final on its OCC trust charter (reported 9 Nov, custody-scoped); sources
  disagree on the exact date, so the entry says "early Nov". `crypto.news` is not reachable
  from WebFetch in the sandbox; AlphaSense carries its text. Tiger cortex found no Kredete
  files in the window.

- **16 Nov: base, sweep and layout.** Branched off `claude/augustus-landscape-refresh-2026-11-09`
  (still the newest refresh branch; `main` still lacks the dashboard). Live artifact and that
  branch's fragment were identical bar a trailing newline. Open refresh PRs are now #4–#10 —
  seven stacked drafts, each based on the previous branch; a human needs to merge the chain.
  AlphaSense `auto` returned in ~2 min and was again the productive source; cortex took ~6 min
  and found nothing on-topic beyond a Revolut survey; `ask_third_party_research` finished in
  ~4 min this time. WebSearch returned nothing dated November for the private names.
- **AlphaSense reports a law-firm alert's date as the event date.** It listed the OCC GENIUS
  final rule as 12 Nov (a Latham note); the rule itself issued 21 Oct (Bulletin 2026-50).
  Check regulatory dates against the agency or several law-firm alerts.
- **The label-collision check must cover selection-only labels.** Entries outside the
  always-labelled set get a label only when selected. Clicking each row in turn and testing
  the labels after each click turned up six collisions that had shipped for weeks (BVNK,
  Revolut, HSBC, TCH). Fixed with `label` overrides: BVNK upper-right
  (`dx 12, dy -13, start`), HSBC and Revolut centred below (`dx 0, dy 24, middle`), TCH to
  the left. The bar-name column was widened from 150px to 172px so "Open USD · Open Standard"
  stops ellipsising. `verify-dashboard.js` in the repo runs every check in the
  verification list: `node verify-dashboard.js $PWD/augustus-competitive-landscape-standalone.html`
  prints PASS or FAIL. It clicks every `#tbody tr` and intersects every `.pt-label` rect with
  the other labels and with every `.mark` rect.
- **Re-score trigger pending a human call: JPMorgan overlap.** Kinexys went live interoperating
  with DBS Token Services via Partior (16 Nov), which partly meets the "opens to non-JPM
  institutions" trigger in the JPM verdict. Held at 6 because it is bank-to-bank
  interoperability for a shared corporate client (Ant International), not dollar clearing sold
  to a foreign FI.

- **23 Nov: base, sweep and fixes.** Branched off `claude/augustus-landscape-refresh-2026-11-16`
  (`main` still lacks the dashboard); live artifact and that branch's fragment identical bar a
  trailing newline. Egnyte file was at 10 versions before upload. Sources reached: AlphaSense
  (~3 min), `ask_news` (~4 min), `ask_third_party_research` (~4 min), `ask_cortex` (~5 min —
  mostly found this dashboard itself plus one Erebor item in TomorrowX summit notes), WebSearch.
  InsiderScore still unattached.
- **Check the date on any volume figure from a commentary source.** AlphaSense surfaced "CPN
  above $58bn annualised" from a Zacks piece; it is Circle's 30 Oct figure, while the 3Q26
  quarter-end figure is $41.3bn. Both now shown. The board had carried July's $23bn as current
  for three months — when a public company reports a quarter, refresh the metric rows that
  quote its prior quarter, not just the news list.
- **`verify-dashboard.js` now fails on label collisions.** Until 23 Nov it printed them but
  only failed on errors, overflow, glyphs and clipping.
- **Adjacent charters not added (23 Nov):** Payoneer (OCC preliminary conditional trust charter,
  20 Nov; SMB cross-border stablecoin issuer), MoonPay (trust filing 17 Nov), OakNorth (first
  foreign digital bank with a US national charter, via acquisition, 20 Nov). None sells FI USD
  clearing; mentioned in the OCC card only.

- **30 Nov: base, sweep and a correction.** Branched off `claude/augustus-landscape-refresh-2026-11-23`
  (`main` still lacks the dashboard); live artifact and that branch's fragment identical bar a trailing
  newline. Egnyte at 11 versions before upload. AlphaSense `auto` returned in ~2 min and was the only paid
  source that completed: `ask_news`, `ask_cortex`, `ask_third_party_research` and `ask_expert_transcripts`
  all sat on their first activity line for 20+ minutes with no progress and were abandoned. If that
  recurs, dispatch them first thing and do the AlphaSense/WebSearch work while they run, so a stall
  costs nothing. InsiderScore still unattached. Harness note: foreground `sleep N` is blocked outright
  now; run waits with `run_in_background: true`.
- **Correction: Bridge (Stripe) is not charterless.** It has held OCC preliminary conditional approval
  for Bridge National Trust Bank, N.A. since 12 Feb 2026 (CD #1365); the board carried "None — operates
  through partner banks" for months. Third correction needed on this board — when an entry says
  "no charter", search the OCC decisions list before carrying it forward.
- **Swift ledger counts don't reconcile.** AlphaSense (BigGo / crypto.news, 25 Nov) says 17 banks live;
  Sibos-era coverage says 13 live plus six committed. The card carries the named roster and flags the
  discrepancy rather than picking a number.

- **7 Dec: base and sweep.** Branched off `claude/augustus-landscape-refresh-2026-11-30` (`main` still lacks
  the dashboard); live artifact and that branch's fragment identical bar the injected wrapper. Egnyte at 12
  versions before upload. Dispatching all five async jobs first (per the 30 Nov note) worked: every paid
  source completed this week — AlphaSense `auto` ~3 min, `ask_third_party_research` ~3 min,
  `ask_expert_transcripts` ~3 min, `ask_news` ~6 min, `ask_cortex` ~7 min. Cortex found nothing new beyond a
  30 Nov `bankcharterpipeline.html` dashboard under `.../Augustus/05. Market Data and Industry Analysis/Bank Charter Pipeline/`.
  Expert corpus still has no call naming OpenReserve, Lorum, Erebor or Augustus (Tegus coverage stops Jan 2026).
  InsiderScore still unattached. `theblock.co` does not resolve from WebFetch in the sandbox.
- **News-date column is 74px, nowrap.** A range like "1–3 Dec 2026" risks clipping; use a single date and
  put the range in the headline.
- **Broker notes misdate events.** A 30 Nov JPMorgan Research note gave Coinbase's final OCC approval as
  28 Nov; the OCC register says 6 Nov (opened 9 Nov). Same pattern as the Latham/GENIUS note — check the
  agency record before changing a charter date.
- **Customer-side charter to watch: Payward (Kraken).** Conditional OCC national trust charter, 4 Dec 2026,
  custody-scoped. Kraken is an Augustus euro-clearing customer, so this is flagged for a human rather than
  scored; a trust charter does not give Kraken its own dollar clearing.
- **Possible addition awaiting a human call: Singapore Gulf Bank (SGB Net).** Bahrain-licensed digital bank
  running 24/7 USD settlement for institutional crypto clients; went live 3–4 Dec 2026 with Blockchain.com for
  shared APAC OTC clients. Offshore, crypto-institution-focused and not a US-chartered clearer, so not added on
  a routine refresh — but it sells 24/7 dollar settlement to the same exchange tier Augustus clears for.

## Watchlist — the dated risks

| What | When | Why it matters |
|---|---|---|
| TCH tokenized deposit network | H1 2027; tech partner (Quant) picked 24 Sep 2026 | Makes 24/7 USD settlement table stakes for anyone banking a member |
| Cari Network production launch | targeted end of 2026 | Same threat as TCH, one tier down at the regional/community-bank level; now bank-funded ($32.5m, 2 Sep 2026) with 30+ member banks and a live pilot |
| 21-bank shared dollar stablecoin (Project Faro) | 1H 2027; ~$270m committed 10 Nov 2026 | Same, for the stablecoin leg |
| Swift shared ledger rollout | ongoing; live USD transfer 4 Oct 2026; reported out of pilot 25 Nov 2026 (13–17 banks live, counts differ), 19+ expected by end-2026 | Hands incumbents the multi-bank reach Augustus expected to own |
| ICBA v. OCC (DDC) | filed 2 Oct 2026 | Seeks to void the Mar 2026 final rule and Interpretive Letter 1176 behind **national trust** charters for largely non-fiduciary firms. Hits Lorum (pending), Anchorage, Circle and Bridge (conditional, Feb 2026); does **not** reach the full-service charters held by Augustus, OpenReserve, Revolut, Erebor or Column. A win for the ICBA makes Augustus's charter scarcer; a loss entrenches the cheap route |
| OpenReserve capital raise | by Sep 2027 (corrected — not 12 months from the Apr 2026 seed); targets opening by Mar 2028 | $210m paid-in and 12% Tier 1, or the charter approval lapses |
| Revolut FDIC + Fed approvals | targeting 1H 2027 | Turns a conditional approval into a real bank |
| World Liberty OCC trust charter | pending; USD1 depeg 28–29 Nov 2026, OCC review announced 2 Dec | First test of whether a stablecoin incident slows the trust-charter pipeline the ICBA is already suing over |
| Lorum OCC trust decision | filed 31 Mar 2026 | A Fed account would end its partner-bank dependency — but SCOTUS left master accounts discretionary (Custodia cert denied 16 Nov 2026) |
