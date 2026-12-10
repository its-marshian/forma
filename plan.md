# Lathe — Startup Plan

> **Design it. Build it. It's already code.**
> Lathe is a visual development platform: people design web and mobile apps on a canvas or by talking to AI, and every design *is* the real source code. No designer → developer handoff.

Last updated: 2026-12-08

---

## 1. The problem

Today a product is designed in Figma, then handed to developers who recreate it in code. The design and the application are two separate things, so every screen is built twice and drifts apart.

**Lathe removes the gap:** the canvas edits real React code. What you see is what ships.

## 2. Who it's for

1. **Non-technical founders** — turn an idea into a real product without hiring a designer and a developer first. *(Primary design target: they must never need to know React or CSS.)*
2. **Vibe coders** — people building with AI agents who want visual control over how their app looks.
3. **Designers** — their work becomes production code, not a mockup.
4. **Developers and small teams** — faster frontend work on a normal codebase they own.

## 3. Decisions made

| # | Decision | Status |
|---|---|---|
| D1 | **Build on the Onlook fork** (this repo) rather than starting from scratch. It already provides the canvas, visual ↔ code sync via `data-oid` + AST edits, AI agent with tools, code editor, branches, publishing, teams and billing. | ✅ Decided |
| D2 | **Product category:** visual development platform, code-native. Code is the source of truth. | ✅ Decided |
| D3 | **Two modes, one project:** Designer mode (visual) and Autonomous mode (AI chat) edit the same code; switching modes never forks the project. *(D14 proposes presenting them as one workspace with a Simple/Advanced toggle; same code either way.)* | ✅ Decided |
| D4 | **Code access:** simple visual experience by default, full code view/editing always available. | ✅ Decided |
| D5 | **V1 targets: web apps/websites + mobile apps.** Most users are building mobile apps. | ✅ Decided |
| D6 | **Mobile stack:** Expo (React Native) + Expo Router + NativeWind. Rendered on the canvas via Expo's web build; tested on a real phone via Expo Go. Go/no-go after a spike (Milestone 4). | ✅ Decided, pending spike |
| D7 | **Leave CodeSandbox → Daytona** for sandboxes ($200 free credit, ~$0.17/hr for 2 vCPU/4 GB billed per second, auto-stop, open source so it can be self-hosted later). | ✅ Decided |
| D8 | **Daytona integration design:** a small agent inside each sandbox (extending `apps/web/server`) that the browser talks to through a per-sandbox token. The Daytona API key stays on the server only. Chosen over relaying every file operation through the Next.js server (slower, and serverless functions can't hold long-lived connections). | ✅ Decided |
| D9 | **Keep the existing stack** (MobX, CodeMirror, tRPC, Supabase, Drizzle, OpenRouter). No rewrites to Zustand/Monaco/etc. | ✅ Decided |
| D10 | **Compete on output quality**, not feature count. AI design quality is a first-class engineering problem with benchmarks. | ✅ Decided |
| D11 | **New Lathe UI/UX.** Start from Onlook's UI (`packages/ui` and the editor components) but redesign it significantly: Lathe's own visual identity, design system, editor layout and flows built for non-technical users. Reuse the underlying primitives (Radix, Tailwind, shadcn-style components) and editor logic; change what users see and how they move through the product. | ✅ Decided |
| D13 | **Brand direction: "Oxide + Machinist", dark by default.** *Machinist:* precise graphite editor chrome kept **neutral grey** (designers must judge their own colors against it), near-square radius, mono readouts (W/H/X/Y). *Oxide:* the **temper band**, the heat-tint colors of steel turned on a lathe (straw → bronze → copper → violet → blue), used only for signature moments: logo, AI activity, publish. **Straw** `#e8c268` is the single UI accent (selection, primary action, focus); safety orange for warnings. Type: **Archivo** (UI; 125% width for display via `font-display`) + **JetBrains Mono**. Replaces the first "warm & friendly" pass (ember/cream/Figtree/Fraunces), rejected as too generic. Light theme defined but stays off (`forcedTheme="dark"`). Later: custom wordmark and a licensed display face. | ✅ Decided 2026-12-07 |
| D14 | **Simple by default, Advanced on demand.** Non-technical users are the default audience for every screen. One workspace (canvas + chat + click-to-ask) replaces the Design / Autonomous choice; designer and developer tools (properties in CSS terms, layers, branches, code, free placement) sit behind a single **Advanced** toggle. Plain language everywhere; nothing in Simple mode can silently break the phone layout. Rationale: choosing between two workspaces is a builder's mental model, and recent work (Figma-style properties, multi-screen) served designers more than the primary audience (§2). See Milestone 2B. | ✅ Decided 2026-12-08 (built: Advanced switch replaces the Autonomous/Design switch) |
| D12 | **Name: Lathe.** A lathe shapes raw material directly into the finished object, just as the product turns a design directly into the real app. Domain: **latheai.app** for now (chosen 2026-12-10: `.app` suits non-technical builders better than `.dev`; "try" sounds like a trial for a paid product); move to **getlatheai.com** once it's bought (registry lookup showed it free on 2026-12-07). Chosen over Forma (clashes with Autodesk Forma, a design product), Hewn (pending "HEWN AI" US trademark for software and design services) and Knit (crowded with other software companies). | ✅ Decided, pending trademark check and domain purchase |

### Out of scope for V1 (revisit after launch)

- Native desktop apps (Tauri)
- 3D / React Three Fiber experiences
- Realtime multiplayer editing (Yjs) — teams and invites already exist; simultaneous editing comes later
- AI image/video generation (Higgsfield)
- Self-hosted sandboxes

## 4. What already exists (starting point)

| Area | Where |
|---|---|
| Editor state (~25 managers) | `apps/web/client/src/components/store/editor/engine.ts` |
| Canvas ↔ iframe bridge | `apps/web/preload`, `packages/penpal` |
| JSX/TSX parsing & code edits | `packages/parser` |
| AI agent, prompts, ~20 tools | `packages/ai`, `apps/web/client/src/app/api/chat/route.ts` |
| Sandbox abstraction | `packages/code-provider` (CodeSandbox + local fs implemented; E2B/Daytona/Vercel/Modal enum stubs) |
| API (tRPC) | `apps/web/client/src/server/api/routers/*`, mounted in `root.ts` |
| DB schema | `packages/db` (Drizzle + Supabase) |
| Billing | `packages/stripe`, `routers/subscription` |
| Publishing | `routers/publish` (Freestyle) |
| UI component library | `packages/ui` (Radix + Tailwind, shadcn-style: ~50 components, `globals.css`, `tailwind.config.ts`) |
| Editor screens | `apps/web/client/src/app/project/[id]/_components` (top bar, left/right panels, canvas, editor bar, bottom bar, branches, members) |
| Marketing & dashboard screens | `apps/web/client/src/app/_components`, `app/projects`, marketing routes under `app/*` |

---

## 5. Milestones

Each milestone ends with exit criteria that must be true before moving on.

### Milestone 0 — Make it ours (rebrand & housekeeping)

**Goal:** Lathe can be shown publicly without legal or dependency risk.

- [ ] Buy **latheai.app** (the code uses it since 2026-12-10; `.app` is HTTPS-only) and later **getlatheai.com** (then switch: `SITE_URL`, `packages/constants/src/contact.ts`, the git author, package.json homepages, the preview-proxy host); book the trademark clearance search for "Lathe"; secure matching social handles and app store name. Then verify the domain in Resend (the app sends from `support@`/`hello@latheai.app`).
- [x] Keep `LICENSE.md` (Apache-2.0) and upstream copyright; add a `NOTICE` stating Lathe is derived from Onlook and that files were modified. *(Done 2026-12-08.)*
- [x] Replace Onlook name/logo/domain across the app. *(Done 2026-12-08: product strings, 5 locales, email, AI prompt (tool id `onlook_instructions` kept for saved chats), OpenRouter headers, git author, package fields, "Built with Lathe" badge, placeholder `Icons.LatheLogo` + favicon. Marketing: renamed and claims trimmed (no YC, GitHub stars, open-source, SSO, Figma/MCP, testimonials or contributors); every page uses `marketingMetadata`; "Book a demo" → "Start building". Onlook links removed: `ExternalRoutes` are all `null` until ours exist, and nav/footer/site map hide null links. RB2B and Zaraz trackers removed. Internal ids such as `onlook-preload-script.js` and the `onlook-display-name` git notes ref are kept.)*
- [x] **Rewrite Terms and Privacy Policy** in plain English (`app/terms-of-service`, `app/privacy-policy`, shared `app/_components/legal.tsx`), with the provider list from `src/env.ts`. *(Done 2026-12-08, not lawyer-reviewed.)* Open: fill the `[bracketed]` facts in `LEGAL` (company name, address, governing law, venue, effective date) with a lawyer; the pages show a draft notice until then.
- [x] **Host our own preload script** — every environment now loads `/onlook-preload-script.js`, which the editor copies from the Lathe app into each project's `public/`; the old jsdelivr URLs are in `DEPRECATED_PRELOAD_SCRIPT_SRCS` so they get replaced. *(Done 2026-12-08.)* Open: strip the preload `<Script>` tag from the published build (publishing skips the file, so the tag 404s on live sites).
- [x] Move `OPENROUTER_API_KEY` reads into `@/env` validation. *(Already validated in `src/env.ts`; the one direct read is in `packages/ai`, which can't import `@/env`.)*
- [x] Decide on `imageRouter` (`routers/image.ts`): deleted (unused and never mounted).
- [x] Discard the line-ending-only fixture changes; add a `.gitattributes` so Windows checkouts don't break parser tests. *(Done 2026-12-08: parser fixtures are `eol=lf`; `layout.test.ts` no longer rewrites fixtures on every run.)*
- [x] Account and project deletion unpublish sites (preview and custom domains) and delete Daytona sandboxes, best effort, before the rows go (`src/server/project-cleanup`). Terms updated. Shared projects owned by someone else are left alone.
- [ ] Commission a real logo (the current mark is a placeholder; full brand work is in Milestone 2).
- [ ] Decide on upstream sync strategy (periodically merge Onlook fixes, e.g. security patches like the recent IDOR fix).

**Exit criteria:** no Onlook branding visible to users; the app loads no Onlook-hosted assets; `bun test` and `bun run typecheck` pass.

### Milestone 1 — Move sandboxes to Daytona

**Goal:** every project runs in a Daytona sandbox; CodeSandbox is no longer required.

- [x] Create Daytona account; `DAYTONA_API_KEY` in local `.env`. *(Done 2026-12-07.)*
- [x] Add `DAYTONA_API_KEY` to `src/env.ts` (server-only); make `CSB_API_KEY` optional.
- [x] Server-side `DaytonaProvider` in `packages/code-provider`: create, create-from-git, fork (falls back to copying files — Daytona returns 422 for forking container sandboxes), stop, delete, preview URL, agent session. *(Done 2026-12-07; `apps/web/server/scripts/daytona-smoke-test.ts` passes against real Daytona.)*
- [x] In-sandbox agent (`apps/web/server`): file read/write/list/stat/rename/copy/delete, file watching, terminals, background commands, git status, dev-server task — exposed over WebSocket tRPC with per-sandbox token auth. *(Done 2026-12-07; 11 tests in `apps/web/server/test`.)*
- [x] Daytona snapshot `lathe-nextjs-v2` (was v1) containing the agent, Bun and a Next.js 16 starter (`scripts/build-daytona-snapshot.ts`). *(Done 2026-12-07.)*
- [x] Templates: `sandbox-host.ts` maps every template id in `packages/constants/src/csb.ts` to the Daytona snapshot (Blank → empty workspace). Later: one snapshot per template (Expo in M4).
- [x] Browser-side provider that talks to the agent: `LatheAgentProvider` in `packages/code-provider/src/providers/lathe-agent`, selected by `CodeProvider.Daytona`. *(Done 2026-12-07.)*
- [x] Switch `editor/sandbox/session.ts` and the local-import flow to `CodeProvider.Daytona`.
- [x] Agent: workspace download as zip — one-time link (60 s) from `fs.createDownload`, served at `GET /download/<ticket>`; skips node_modules, .next, .git. *(Done 2026-12-07; snapshot rebuilt as `lathe-nextjs-v2`.)*
- [x] Update `routers/project/sandbox.ts` (`getSandboxPreviewUrl`, create/fork/hibernate), `branch.ts`, `fork.ts`, `publish/helpers/fork.ts`.
- [x] Auto-stop idle sandboxes after 15 min; archive after 7 days (set in `DaytonaProvider.createProject`). *(Done 2026-12-07.)*
- [x] CodeSandbox kept for legacy projects: ids route by shape (UUID → Daytona, slug → CodeSandbox); new projects go to Daytona whenever `DAYTONA_API_KEY` is set. Remove CodeSandbox once old projects are migrated.
- [ ] **Preview proxy in production.** Code is ready (2026-12-08): the proxy and client support a flat host scheme (`3000-<id>.preview.latheai.app`) when `PREVIEW_UPSTREAM_DOMAIN` / `NEXT_PUBLIC_PREVIEW_UPSTREAM_DOMAIN` are set, pass on `X-Forwarded-Proto` behind TLS, and ship as `apps/web/server/Dockerfile.preview-proxy`. Left to do once the domain is bought: deploy it with a wildcard DNS record and certificate for `*.preview.latheai.app`, following "Preview proxy" in `apps/web/server/README.md`. Alternative: Daytona Tier 3 removes the warning.

**Exit criteria:** create a project, edit on canvas, use the AI chat, open a terminal, create a branch, fork and publish — all on Daytona with no CodeSandbox key set. Measured cost per active user-hour is recorded.

### Milestone 2 — New Lathe UI/UX

**Goal:** Lathe looks and feels like its own product, and a non-technical user can find their way around without help. Built on Onlook's UI, significantly redesigned.

*Can run in parallel with Milestone 1: the redesign touches `packages/ui` and screen components, while the Daytona work touches the sandbox layer.*

**Design phase**
- [ ] Brand identity: name usage, logo, color palette, typography, iconography, tone of voice.
- [ ] UX research: 5–10 interviews with target users (especially non-technical founders) and a review of where today's Onlook flows confuse them.
- [ ] Map the core user journeys: sign up → first project → first design → preview on device → publish/export.
- [ ] Wireframes, then high-fidelity designs for: landing page, dashboard/projects, new-project flow, editor (Designer mode), AI chat (Autonomous mode), code view, settings and billing.
- [ ] Usability-test the prototype with 5 target users before building.

**Design system (`packages/ui`)**
- [x] New design tokens in `globals.css` and `tailwind.config.ts`: colors, type scale, spacing, radius, shadows, motion. Dark and light themes. *(Done 2026-12-07, per D13: graphite semantic tokens for both themes, neutral gray ramp, `straw` ramp, `temper-*` colors + `bg-temper` utility, `signal-orange`, `font-sans`/`font-mono`/`font-display`, machined radius, neutral shadows, `ease-soft`/`ease-snap`, `--motion-duration-*` with reduced-motion. Contrast checked: text ≥ 4.0:1 on every surface, ≥ 5:1 on the main ones.)*
- [ ] Restyle the existing components (button, input, dialog, dropdown, tabs, sidebar, color picker, etc.) to the new system; keep the Radix primitives underneath. *(Done: button (visible focus ring), input, textarea, select, dialog, alert-dialog, dropdown, context menu, popover, hover card, tooltip, tabs, toggle, toggle group, checkbox, radio, switch, slider, badge, kbd. Left: color picker, command palette, sheet, and the editor's own hand-styled controls — those go with the editor shell redesign.)*
- [ ] Add new components the redesign needs.
- [ ] Document components in Storybook (already set up in `apps/web/client`).

**Screens**
- [ ] Editor shell redesign (`app/project/[id]/_components`): top bar, left panel (layers, pages, components, assets), right panel (properties), editor bar, bottom bar. *(Visual pass started 2026-12-07: solid graphite chrome, temper mark, segmented Design/Code/Preview switch, straw Publish; compact left rail + flyout; straw selection for frames, elements, layers and pages (was teal/red); signal-orange measurements and snap guides; straw active tool; chat panel restyled. Left: layout/flow changes, editor bar and properties panel.)*
- [ ] Clear switching between Designer mode, Autonomous mode and code view, all on the same project. *(Started 2026-12-07: Autonomous | Design switch in the top bar, remembered per browser; Autonomous = chat left + live app in a device frame; Design = canvas fitted between panels on open, Code and Preview as toggles; Preview = app in a desktop/tablet/phone frame with picker. Free placement built: drag an element on the canvas to reorder it in the layout; hold Alt to place it freely (writes `absolute` + left/top/width, makes a static parent `relative`, one undoable step; a hint warns it won't adapt to other screen sizes). Reorder is only allowed when the element is written directly inside its DOM parent's JSX and the child counts match (`getDirectJsxChildOids` in `@onlook/parser`); otherwise the drag shows "Can't reorder here — hold Alt" instead of writing a broken move. Known gap: undo of any style edit writes computed originals back as classes (`static left-auto …`) instead of removing them.)*
- [ ] Figma-style Design workspace *(Started 2026-12-08)*: no top bar; left = icon rail + docked panel (project, branch, Autonomous/Design switch, pages above layers); right = header (avatar, undo/redo, ▶ preview, Publish) + **Design | Chat** tabs, Design = properties (Position X/Y, Layout W/H + resizing + auto layout, Appearance opacity/radius, Fill, Stroke, Typography) replacing the floating style toolbar; bottom toolbar gains the Code `</>` toggle; every static page gets its own labelled frame side by side (once per project/branch). Frames have no chrome (name label, thin straw outline, corner handle) and grow to their page's full height. **Multi-screen canvas:** a Frame tool in the bottom bar adds another screen (Desktop 1440×900, Tablet 834×1112, Phone 390×844) of the selected page to the right of the others; up to 12 screens. **Library** rail tab: 9 ready-made sections (navbar, hero, features, pricing, testimonials, FAQ, CTA, contact, footer) — drag one onto any screen to insert it (written to code, one undoable step), or "Ask AI" to have the agent build it in the app's own style. **Autonomous** now uses the same unlimited canvas: library + pages on the left, all screens in the middle (drag sections in, drag to reorder), chat on the right; no code view there. **Click-to-ask** in both workspaces: select any element and "Ask AI to change this" opens a box under it ("make this button blue with a hover effect"); the selection is sent as chat context. Replaces the old opt-in mini chat (its setting is no longer used). Next: native inline controls for padding/gap/fill instead of the reused toolbar pickers; rotation; alignment buttons.
- [ ] Simplified properties panel, code hidden by default, and onboarding → moved to **Milestone 2B** (Simple/Advanced, prompt to full site).
- [x] Dashboard and project management (`app/projects`). *(Done 2026-12-07: sidebar with grouped nav, search (`/`), starred; Recents, My projects, Shared, Templates, Trash pages; grid/list, sort; "New web app" tile; live preview thumbnails captured from the editor. Trash is a placeholder until projects are soft-deleted.)*
- [ ] Marketing site and pricing page (`app/_components`, `app/pricing`, etc.).
- [ ] Device frame UI that will also serve phone frames in Milestone 5.
- [ ] Accessibility pass (keyboard navigation, contrast, focus states) — WCAG 2.1 AA.
- [ ] All new user-facing text in `messages/*.json` (i18n), not hardcoded.

**Exit criteria:** no screen still shows the original Onlook look; 5 non-technical testers complete the core journey (sign up → design a page → preview → publish) without help.

### Milestone 2B — Easy for non-designers and non-technical users

**Goal:** someone who can't design or code goes from an idea to a good-looking, published website in one sitting, without help and without being afraid of breaking it. *(Product review 2026-12-08: Lathe is still a power tool with a nicer look; most recent work served designers. This milestone re-centres the product on the primary audience in §2. Builds on Milestone 2's shell; can start now.)*

**Build first (in this order)**

1. **Prompt to full site.** Replace the blank Next.js starter ("To get started, edit page.tsx") as the first thing users see.
   - [x] New-project flow asks: business name and type, a vibe (modern, playful, minimal, premium…), optionally a reference website URL or screenshot. *(Done 2026-12-08: "New website" dialog from the dashboard's Web app button and new-project tile — 8 business types, name, "what do you do", pages pre-picked per type, 6 looks, reference URL (validated) and screenshot; "Start from a blank page instead" kept as a small link. `app/projects/_components/new-site/`.)*
   - [ ] The AI generates a full multi-page site (home, about, services/pricing, contact) with real copy for that business, using the brand kit (item 4). *(Built 2026-12-08, not yet run end to end: the dialog stores a localized brief as the project's creation request; the create-mode system prompt (`packages/ai/src/prompt/constants/create.ts`) now requires every listed page as its own route, shared header/footer navigation, real copy in the brief's language, a small design system, mobile-first layout, no starter leftovers, and `scrape_url` for a reference site (Firecrawl key not set yet, so it falls back to the brief). Pages the AI creates get their own screens: pages are rescanned when the AI finishes. Brand kit wiring waits for item 4.)*
   - [x] Business types (restaurant, salon, services, shop, app, portfolio, event, other) each bring a default page set. *(Full no-typing templates still to do.)*
   - [x] First view: their own site, nearly done, with phone and desktop side by side (item 7). *(Projects created from a brief get a 390×844 phone screen beside the desktop one; the chat tab opens so the build is visible.)*
   - [x] Every entry point opens the dialog. *(Done 2026-12-08: dashboard Web app button, new-project tile, and the editor's project menu → New Project → New website; "Blank Project" stays in that menu. The old `projects/_components/select` component is no longer used anywhere — delete it in a cleanup pass.)*
2. **Simple vs Advanced, one workspace** (D14).
   - [x] Merge Design and Autonomous: canvas in the middle, chat on the right, Library + Pages on the left, click-to-ask on every element. *(Done 2026-12-08: Simple is the former Autonomous layout; `Workspace.SIMPLE` / `Workspace.ADVANCED`, stored values unchanged so saved choices survive.)*
   - [x] **Advanced** toggle reveals properties (CSS terms), layers, branches, code view and free placement. Off for new users. *(Done 2026-12-08: one "Advanced" switch in the Simple top bar and in the Advanced left panel. Simple hides the branch, the Code toggle/hotkey and "open in code"; Alt-drag free placement and Alt image drops only work in Advanced, and the "can't reorder here" hint points to the AI instead. Remembered per browser for now — move to user settings when settings get a DB field.)*
   - [x] Simple-mode properties: plain labels and visual controls only. *(Done 2026-12-08: right panel **Chat | Edit** (opens on Chat); Edit has text colour swatches + custom, size S–XXL, regular/bold, alignment, background (incl. none), space inside, space above/below, corners, and a "Turn on Advanced" link. Every control is a normal undoable style edit. Image replacement and inline text editing come with item 3; swatches switch to brand colours with item 4.)*
   - [x] Known issue: after undoing a style edit, the canvas can keep showing the undone style until the screen reloads (the code is correct). Same root as the undo gap noted in Milestone 2. *(Fixed: each code change now records the files' exact text before and after (`WrittenFile` from `code.write`), and undo/redo put that text back when nothing else changed the file since; otherwise they replay the reversed action as before. Undo also clears the edit's live canvas style. So undo no longer writes computed values like `static left-auto` as classes. Verified in the browser: green background → undo → file back to the identical line, canvas updated at once. Watch out: MobX wraps actions pushed onto the observable undo stack, so per-action data must be keyed by the stored object. Classes written by older undos (e.g. in the test project) stay until edited.)*
3. **Edit directly on the page.**
   - [x] Double-click any text to type in place (written to code). *(Done 2026-12-08, both workspaces: double-clicking plain text starts the existing in-place text editor instead of opening code. Double-clicking anything else opens the Edit tab in Simple and still opens code in Advanced. Text that mixes in other elements still goes to the AI or code. "Is this plain text?" is decided from the element's JSX, because the preview's `isChildTextEditable` is a stub that always says yes. The same check now guards Enter and right-click "Edit text".)*
   - [ ] Click an image to replace it: upload, stock photo search, or AI-generated. *(Upload and "pick one from your site" done 2026-12-08 in the Edit tab for images: uploads go to `public/`, the `src` is rewritten as one undoable code change (`components/store/editor/code/attributes.ts`). Images chosen in code (an import or a variable) are handed to the AI instead. Stock search needs a provider decision; AI images stay out of V1.)*
   - [x] Click a colour to pick from the brand colours (plus "custom"). *(Done 2026-12-08: Edit tab swatches show "Your brand" (theme colours, applied by name so later theme changes follow) above the standard colours and the custom picker. Item 4 makes sure every site has a brand kit to show.)*
   - [x] Click a link or button to set where it goes (page picker, URL, email, phone). *(Done 2026-12-08: Edit tab "Link" for links and buttons, with Page / Website / Email / Phone and validation. Plain links are rewritten in code as one undoable change. Buttons (need a link around them) and links computed in code (menus built from lists, where one edit would change every item) are handed to the AI with the chosen target. Known gap: clicking the text inside a link selects the text, not the link.)*

**Then**

4. **Brand kit, set once.**
   - [x] Logo, brand colours, fonts and corner style captured during onboarding (or extracted from the reference site/logo). *(Done 2026-12-08: the New website dialog has a "Your brand" row (main colour, accent, font pair, corners) that starts from the chosen look and stops following it once changed; with a reference URL or screenshot, "Take my colours and fonts from this inspiration" asks the AI to pick them in the same format. The logo is uploaded from the Brand panel after creation (saved as `public/logo.*`, then the AI places it); logo colour extraction is not done.)*
   - [x] Stored as design tokens in the project; Library sections, AI output and new pages all use them. *(Done 2026-12-08: the kit is a marked Tailwind v4 block in `globals.css` (`--color-brand`, `brand-foreground`, `accent`, `surface`, `ink`, `muted`, `--font-heading`, `--font-body`, `--radius-brand`) plus a Google Fonts import on the first line, written by `utils/brand-kit` + `components/store/editor/code/brand-kit.ts` as one undoable change. The system prompt tells the AI to use the tokens and never edit the block; the create prompt adds the brief's kit verbatim. Dropped Library sections switch from neutral zinc to the tokens when the site has a kit. The Edit tab's "Your brand" swatches come from the kit. Note: the old theme scanner needs a `tailwind.config`, which Tailwind v4 starters don't have, so before this no new site had brand colours.)*
   - [x] Changing a brand colour updates the whole site. *(Done 2026-12-08: Simple mode's left panel has a **Brand** tab (start from a look, six colours, font pairs, corners, logo, "Apply my brand to the whole site" for parts built before the kit). Verified in the browser: picking a look restyled every screen, and undo restored the original stylesheet. Not yet run: a real AI build with a kit from the dialog.)*
5. **Safe to experiment.**
   - [x] One-click "Undo AI change", reverting all files it touched. A "before" checkpoint (`git-before`) is saved when each message is sent; the bar under the latest AI reply restores it (current code saved first) and offers "Bring it back". Only the latest reply gets the bar, since undoing an older one would also undo every change after it — older versions are in History.
   - [x] Version history: Simple mode's left panel has a History tab ("Before/After “request”", Today/Earlier, "Go back"), built on the git checkpoints, without the words "branch" or "commit". Thumbnails are not done yet: they need a screenshot stored per checkpoint.
   - [x] After each AI change, show what changed: a plain-language summary ("Changed: Home page, /about page, Styles") from the files between the before and after checkpoints. The highlight on the canvas is not done yet.
   - [x] Remove risky tools from Simple mode: done in item 2 (Alt-drag free placement is Advanced only).
6. **Plain language and no technical errors.**
   - [x] Rename for Simple mode: the Edit tab already says "Space inside/above and below" and "Screen"; the "main" branch chip above the chat box and the per-branch "Restore Branch" menu on messages are Advanced only (Simple has Undo and History); the publish menu says "Your website address" and hides the build settings. Custom domain wording is left for the item 8 wizard.
   - [x] Never show raw errors: `friendlyError(error)` (`src/utils/friendly-error`) sorts any error into starting / offline / timeout / signed out / limit / not found / general, shows a plain message, and logs the detail (console + PostHog `captureException`). Used by every toast that showed `error.message`, the chat error (now with "Try again", which resends the last message), and the "couldn't open this project" page (Try again / Go to my projects). A failed publish in Simple mode shows a plain message and "Ask the AI to fix it" instead of the build log.
   - [~] Real progress steps: each screen shows "Waking up your site → Loading your files → Opening the editor", ticked from real state, with "Reload" after 45 s. Cutting the cold start itself (pre-warmed sandboxes, faster snapshot boot, < 10 s) is not done.
7. **Phone and desktop by default.**
   - [x] Every new project opens with a desktop and a phone screen (390×844) side by side: `createDefaultFrames` in `@onlook/db`, used when creating and when forking a project. Projects made before this keep their screens; "Add screen" adds a phone.
   - [x] Automatic mobile check: the preload script's `checkMobileLayout()` finds content wider than the screen (ignoring sideways-scrolling areas), text running into other text, and tap targets under 24px (links inside a sentence are exempt). It runs on every screen narrower than 768px, 1.5 s after its page changes. The screen's label shows "Works on phones" or "N phone issues"; the list selects each element on click, and "Fix it" sends them to the AI with their `data-oid`.
8. **Make "done" easy.**
   - [x] Publish in one click to a free subdomain (`name.<hosting domain>`, set by `NEXT_PUBLIC_HOSTING_DOMAIN`); custom domain via a step-by-step wizard (links to Milestone 6 publishing).
     - Simple publish menu: an editable address (suggested from the project name, checked as you type, made unique with a short code if taken), then "Publish my site". The address can only be picked before the first publish. Without `NEXT_PUBLIC_HOSTING_DOMAIN` it says publishing isn't set up.
     - "Connect my domain" opens a wizard: domain → DNS records to copy → check → publish. Needs Pro (the first step offers plans otherwise).
     - Not tested end to end locally: Freestyle and the hosting domain aren't configured.
   - [x] Contact forms that actually email the owner, without setup.
     - `/api/forms/[projectId]` emails the project owner through Resend (reply-to is the visitor's email), with a honeypot, size limits and a rate limit (in memory: per server instance, resets on restart). Plain HTML posts get a thank-you page or `_redirect`.
     - The AI is told the endpoint for new forms; the library's Contact section is wired to it on drop.
     - Not tested end to end locally: `RESEND_API_KEY` isn't set (the endpoint answers 503 `not_configured`).
   - [x] SEO basics and social preview images (title, description, share image, favicon) generated automatically and editable in plain language.
     - New sites get a real title, description and `app/icon.svg` from the create prompt.
     - Publish menu → "Search & sharing": Google-style preview, title/description with length hints, share image and icon upload (`opengraph-image.*`, `icon.*`), and "Write them for me". Layouts with complex metadata are handed to the AI instead.
9. **Suggest what to do next.**
   - [x] Chat empty state and after each change: one-click suggestions that fit the site ("Add a contact form", "Add testimonials", "Make it feel more premium", "Add a pricing page").
     - "What next?" chips in Simple mode, on the empty chat and under the latest AI reply. Chosen without an AI call (`utils/next-steps`) from the routes, the source and the phone check: build the site (while the starter page is there), fix phone issues, contact form, testimonials, pricing, about, FAQ, Google title, plus rotating evergreen ideas (premium, animations, friendlier words, more pictures). One click sends the prompt; used ones aren't offered again in that session.
     - Keyword checks are English-leaning (a Spanish "Opiniones" section still gets "Add testimonials"). The old AI suggestion endpoint (`chat.suggestions.generate`) stays unused.
   - [x] Short first-run tour (3–4 steps max) and inline tips the first time a feature is used.
     - Four steps (your site, chat, sections/brand/history, publish), shown once per browser after the project opens; "Show me around" in the project menu restarts it.
     - Tips until closed: the Edit tab ("double-click to change words, ask Chat for anything else") and the first AI change ("undo here or use History"). Remembered per browser (`lathe_onboarding_seen`), not per account.
     - Not yet seen in the browser: the chips and tip after a real AI reply (no credits spent on testing).
10. **Test with real users.**
    - [ ] Watch 5 non-technical users build and publish a site (screen + think-aloud). Record where they stall; fix the top issues before adding features. Repeat after each item above.
      - Ready: `user-testing.md` (who to recruit, setup checklist, 9-task script, observation sheet, follow-up questions, how to rank fixes).
      - Ready: PostHog `journey_<step>` events along the whole path (`src/utils/analytics/journey.ts`): brief, editor ready, tour, suggestions, sections, undo, history, brand, phone fix, search & sharing, publish, domain wizard, errors. Counts and ids only, no site content.
      - To do (people, not code): set `NEXT_PUBLIC_POSTHOG_KEY`, hosting and Resend on the test server, recruit, run the sessions, then put the top stalls here.

**Guardrail:** while this milestone is open, no new Figma-parity features (rotation, alignment tools, advanced properties) unless they serve Simple mode.

**Exit criteria:** 5 non-technical testers, unaided, each go from sign-up to a published website they're happy to share in under 30 minutes; none of them sees a technical error or needs the Advanced toggle.

### Milestone 3 — AI design quality

**Models (2026-12-08):** until launch everything runs on NVIDIA's free models through OpenRouter, chosen in one place (`PLATFORM_MODELS` in `packages/models/src/llm`): Nemotron 3 Ultra for the chat agent, Nemotron 3.5 Super VL for titles, suggestions and tool-call repair (reasoning off). Ultra is text only, so images and design-review screenshots are swapped for a note (the automatic checks still reach it). **Before launch:** move `agent` to a paid model; free endpoints are rate-limited and their providers may log prompts.

**Goal:** a non-technical user can produce a web app that looks professionally designed.

- [x] **Design benchmark suite:** 50–100 prompts across landing pages, dashboards, SaaS apps; stored with scoring rubric. *(Done 2026-12-08: 60 prompts in 7 categories with `mustHave` lists, an 8-criterion weighted rubric with 1/3/5 anchors, hard-failure caps, run files in `packages/ai/benchmark/runs`, and `bun run bench` to list, start, report and compare runs. See `packages/ai/benchmark/README.md`. No baseline run yet: generating 60 sites spends AI credits, so it waits for a go-ahead; the critique loop below can fill scores in automatically.)*
- [ ] **Render → screenshot → critique → refine loop** in the AI agent (spacing, alignment, hierarchy, contrast, responsiveness, runtime errors). *(Built 2026-12-08, not yet run with a real model: a `review_design` tool screenshots the live desktop and phone screens (scaled down), runs automatic checks in the page (WCAG contrast, broken images, filler text, blank page, too many type sizes, plus the phone checks for overflow, overlap and tap targets) and collects runtime errors. The model sees findings and screenshots together with the benchmark rubric, fixes what scores below 4, and reviews again at most twice per request (`DESIGN_REVIEW_PROMPT` in build modes). Only the latest review's screenshots are resent. Next: run it on a few benchmark prompts to confirm it improves scores and to measure the extra tokens and time.)*
- [x] Improve system prompts and design-system generation (tokens: colors, type scale, spacing, radius) in `packages/ai`. *(Done 2026-12-08: the brand kit now writes a fluid type scale per font pair (`text-display`…`text-small` with line heights; headings shrink on phones, display ≤ 44 px), `py-section` and `max-w-site`; `contrastProblems` checks text/background pairs and every preset passes WCAG AA (bold and playful brand colours darkened). Prompts use the tokens and add concrete design rules; without a brand kit the AI defines the same token names. Follow-up: show `contrastProblems` in the Brand panel.)*
- [x] Click-to-edit AI: selecting an element and asking for a change produces a scoped patch, not a regeneration. *(UI done 2026-12-08: "Ask AI to change this" on any selected element sends it as chat context. Scoping done 2026-12-08: the selection is named as `<selected-element oid name lines>` and the latest message gets `SELECTED_ELEMENT_PROMPT` (change only that element, smallest search-replace edit, keep untouched classes, prefer the usage over a shared component's definition, use the design tokens). Checked with Nemotron 3 Ultra on "make this bigger and green": with the rules it edited only the selected line in one search-replace both times; without them it had to re-read the file to work out which element was meant.)*
- [x] Add tests for editor managers and tRPC routers (currently very thin in `apps/web/client`). *(Done 2026-12-08: `routers/access-guard.test.ts` statically checks that every endpoint taking an id calls a `verify*Access` helper (exceptions listed with a reason); `test/api/router-access.test.ts` calls every such procedure as an outsider against a fake database and expects it to be refused with no writes. `test/editor/` covers the history (undo/redo, kept files, transactions) and mobile-check managers. Bugs found and fixed: `project.create` let anyone create a project for another user or on someone else's sandbox; `invitation.get` returned the invite token to any inviter id and `invitation.suggested` had no access check; `user.trackEvent` attributed events to the id in the input; undoing a resize drag or other style transaction only went back one step.)*

**Exit criteria:** benchmark scores tracked on every prompt/model change; 5 non-technical testers each build a multi-page web app without help.

### Milestone 4 — Mobile spike (go/no-go)

**Goal:** prove the Expo approach works inside Lathe before committing to it.

- [x] Expo + Expo Router + NativeWind template in a Daytona sandbox. *(Spike 2026-12-08, `apps/web/server/scripts/expo-spike.ts`: Expo SDK 58 (RN 0.88, RN Web 0.21, screens in `src/app`), NativeWind 4.2 + Tailwind 3.4 with `darkMode: 'class'` (the default 'media' throws when the editor changes the `<html>` class). **Needs a bigger sandbox:** Metro was OOM-killed at Daytona's default 1 GiB; with 2 vCPU / 4 GiB it peaked at 2.7 GiB including install (Next.js runs in 1 GiB) — size the Expo snapshot and price for it. Hot resize isn't available on our Daytona plan (404), so set resources at creation. Real template snapshot still to build in M5.)*
- [x] Render the Expo web build on the canvas. *(Spike 2026-12-08: the web build renders and hydrates through the Daytona preview URL; Lathe's preload script loads from `public/` via `src/app/+html.tsx` and opens its penpal connection. SDK 58's `+html.tsx` must render `headNodes`/`bodyNodes` from `useServerDocumentContext()` or the app's scripts and CSS are left out. RN Web drops `data-oid`, so a small web-only Babel plugin rewrites `data-oid="x"` to `dataSet={{ oid: 'x' }}`; every View/Text/Pressable/Link then carries `data-oid` in the DOM with no change to the code Lathe writes. Not yet seen inside the real editor iframe (Docker/DB were down): do that first in M5.)*
- [x] Click a `Text` element, change its color in the style panel, confirm the `className` change lands in source. *(Spike 2026-12-08: `packages/parser/test/react-native.test.ts` shows oids are added to RN components and a colour change becomes `text-[#dc2626]` on that `Text` only. Writing that change in the sandbox updated the web preview by hot reload in ~5 s without a page reload, arbitrary value compiled. Clicking in the real editor waits on the iframe check above.)*
- [x] See the same change on a real phone through Expo Go (verify tunnelling from the sandbox works). *(2026-12-08: no tunnel needed — the Daytona preview URL serves the Expo Go manifest and the 8.3 MB iOS bundle (28 s first build) with no warning page; ngrok is blocked from the sandbox anyway. Open `exps://8081-<sandbox>.<daytona proxy>` in Expo Go. Confirmed on a real phone 2026-12-08: the spike app opened in Expo Go with the edited colour.)*

**Result (2026-12-08): GO.** All four steps work; proceed to Milestone 5. Carry over: a 4 GiB Expo snapshot (and its cost per user-hour), the SDK 58 `+html.tsx` shape, the web-only `data-oid` → `dataSet` Babel plugin, `darkMode: 'class'`, and checking selection inside the real editor iframe first.

**Exit criteria:** all four steps work → proceed to Milestone 5. If canvas rendering or phone preview fails → reassess mobile approach before going further.

### Milestone 5 — Mobile apps in V1

**Goal:** design a mobile app in Lathe and run it on a phone.

- [x] Inject the preload script for Expo's web build (`packages/parser/src/code-edit/layout.ts` currently assumes Next.js `layout.tsx`). *(Done 2026-12-08: projects with `app/_layout.*` or `src/app/_layout.*` are detected as `RouterType.EXPO`. On open, the editor puts the preload script in `<head>` of the root HTML `+html.tsx` (creating it if missing, in the SDK 58 shape that renders `headNodes`/`bodyNodes`, or the older shape for SDK < 58), writes `lathe-oid-babel.js` (web-only: `data-oid` → RN Web `dataSet`) and adds it to `babel.config.js` (or creates one) — `packages/parser/src/code-edit/expo.ts`, `sandbox/preload-script.ts`. Checked on the spike sandbox: script in head, `data-oid` on every element, NativeWind styles intact. Expo projects show no pages yet and skip font/layout edits (`getLayoutPath` → null) until the Expo Router pages item.)*
- [x] Map react-native-web DOM back to RN components (`View`, `Text`, `Pressable`, `Image`, `ScrollView`) in the preload script and layers panel. *(Done 2026-12-10: the preload script names RN Web elements from RN Web's own classes (`css-view-`, `css-text-`, `css-textinput-`, the scroll/image/checkbox markers, `tabindex=0` for Pressable/Touchables, `<a>` for Link) into `LayerNode.nativeName`; the layers panel shows View, Text, Image, Pressable, ScrollView, TextInput, Switch, Link with the closest icon. Checked on live RN Web 0.21 markup in the spike sandbox. Selected elements carry the name too (`DomElement.nativeName`): the properties header and AI chat context say `Text`/`Pressable`, and the editor picks tools by the equivalent HTML tag (`utils/react-native.ts`), so a Text gets the text tools. Not yet seen in the editor itself (needs the Expo template).)*
- [x] RN component palette in the insert panel. *(Done 2026-12-10: in Expo projects the Library shows mobile building blocks instead of the web sections (which are HTML): Heading, Text, Button, Image, Text field, Box, Card — React Native components with NativeWind classes, all text inside `<Text>` (`library/native-components.ts`). Dropping one inserts it like a section: the canvas draws it as RN Web would (div/img/input with flex column) and the code gets `<Pressable>`/`<Text>`… plus the missing `react-native` imports, extending an existing import (`packages/parser/src/code-edit/react-native.ts`); `Image` gets `source={{ uri }}`. Strings in 5 locales. Not yet tried in the editor (needs an Expo project in Lathe). Note: `messages/en.d.json.ts` is generated by next-intl only while the dev server watches `en.json` — regenerate it when adding keys or typecheck fails.)*
- [x] Expo Router support in the pages manager (`editor/pages/helper.ts`). *(Done 2026-12-10: `editor/pages/expo.ts`. Every screen file under the router folder becomes a page: `index` is its folder's route, `(group)` folders are left out of the URL, `about.web.tsx` counts as `/about`, and `_layout`, `+html`, `+not-found` and `*+api` files are skipped. Same tree as the App Router scan (everything under Home, folders without a screen as containers). Create writes `name.tsx` with a blank React Native screen; rename moves the file and its sub-screens folder (or the folder for `about/index.tsx`); duplicate copies next to the original, keeping its group and layout; delete removes the file, or the folder too when deleting a page with children. Home can't be renamed or deleted. Page metadata (title/description) is Next.js-only and stays unsupported for Expo. Tested against an in-memory sandbox; not yet tried in the editor.)*
- [x] Phone frames on the canvas (using the device-frame UI from Milestone 2): device sizes, safe areas, status bar. *(Done 2026-12-10: in Expo projects every phone-sized screen (portrait, ≤ 480 wide) gets rounded corners, a status bar (9:41, signal, Wi-Fi, battery; Dynamic Island from 852 tall) and a home indicator. The frame keeps the phone's full size, so the existing device presets (`DEVICE_OPTIONS`) and the Phone screen tool still match; the app's iframe only gets the safe area in between (iPhone sizes: 59/34, 47/34, or 20/0 for home-button phones — `utils/phone-chrome.ts`). Phone frames don't grow to their content height; the app scrolls inside. Checked in the browser on a web project with the mobile flag set in memory: chrome draws, the iframe is 390×763 under a 47px status bar, the selection box sits exactly on the clicked button, the frame outline follows the rounded corners and the resize handle still shows; web projects' frames are unchanged. The status bar and home indicator take the app's own top and bottom colours (read by the preload script's `getEdgeColors`, refreshed after every DOM change), with white icons on dark apps — checked on the dark Next.js starter: black bars, white time and icons. Local dev note: the canvas needs the preview proxy (`bun run preview-proxy` in `apps/web/server`, port 4100); `bun run dev` does not start it.)*
- [x] Mobile-specific AI prompts, examples, and typecheck against Expo. *(Done 2026-12-10: the chat sends `isMobileApp` (Expo router) with every request, including the automatic ones after tool calls; the agent then adds a mobile prompt (`packages/ai/src/prompt/constants/mobile.ts`: React Native components only, all text in `<Text>`, Expo Router files and tabs, NativeWind without breakpoints, safe areas, 44pt targets, `npx expo install`, an example screen) and, for the first message, a build-the-app prompt instead of the website one; mobile apps skip the website contact-form prompt. The typecheck tool now runs the project's own `tsc` (Expo sandboxes have no Bun) and in Expo projects also greps for HTML elements, which pass `tsc` but crash on phones — both commands checked in the Expo spike sandbox. Not yet tried with a real AI chat (costs credits); do that once mobile projects can be created from the UI.)*
- [x] Expo Go QR code preview in the editor. *(Done 2026-12-10: in mobile apps Preview mode's toolbar has "Open on your phone": a QR code of `exps://<sandbox preview host>` (the stored Daytona URL, not the editor's proxy, deep-linking to the current screen with `/--/path`), install-and-scan steps, and a copyable link; previews on this computer say a phone can't open them. `utils/expo-go.ts` + tests; `qrcode.react` added. Checked in the browser with the mobile flag set in memory. Not yet scanned with a real phone from the editor (the spike opened the same kind of URL in Expo Go on 2026-12-08). When mobile projects get created for real, their sandbox must start Metro with `EXPO_PACKAGER_PROXY_URL` set to its own preview URL (as `apps/web/server/scripts/expo-spike.ts` does), or Expo Go gets bundle URLs it can't reach.)*
- [x] Clearly flag native-only modules that can't render on the canvas. *(Done 2026-12-10: in mobile apps the editor scans the app's source for imports of phone-only modules (`utils/native-only.ts`: maps, WebView, secure storage, biometrics, contacts, calendar, SMS, photos, background tasks…, plus modules that need a custom build such as Bluetooth, NFC, HealthKit, in-app purchases, Firebase) with every page scan, so on load and after AI changes. Each screen then gets a "Phone only" badge listing the modules and the files that use them, saying to try them in Expo Go, and warning when Expo Go can't run one either. The mobile AI prompt now prefers web-friendly alternatives and tells the person when a feature can only be tried on a phone. Checked in the browser with the mobile flag and sample imports set in memory (the real scan read the project's 19 files in about 0.2 s); websites show no badge. Edits made in the code editor are only picked up at the next page scan.)*
- [x] Extend the design benchmark with mobile prompts. *(Done 2026-12-10: 10 `mobileApp` prompts (`mobile-01`–`mobile-10`: gym booking, habits, coffee ordering, runs, recipes, church, budget, flashcards, salon, conference), each with a `mustHave` list including tab or stack navigation where it matters. Three criteria have a phone-app reading (`bench rubric mobile`): native feel instead of responsive, pressed instead of hover states, opens in Expo Go without errors. Two new hard failures: `htmlElements` (cap 30) and `unsafeArea` (cap 60). The prompt version now includes the mobile prompts. Still no scored run (it spends AI credits), and the `review_design` critique tool still uses the website reading of the rubric.)*

- [x] Create mobile apps from the new-project screen. *(Done 2026-12-10: "Mobile app" is now selectable, with 7 app types (fitness, food, bookings, shop, community, tracker, something else), phone screens to pick, look and feel, brand colours and corners (no web fonts or blank start), and a mobile brief in 5 locales. It forks the new Daytona snapshot `lathe-expo-v1` (`bun scripts/build-daytona-snapshot.ts --expo` in `apps/web/server`: node 22, Expo SDK 58 default template trimmed to one screen, NativeWind 4 + Tailwind 3, `tsc` clean; 2 CPU, 4 GiB, 10 GiB disk) and creates the project with a single 390×844 phone frame. On start the sandbox writes `~/.lathe/preview.env` with `EXPO_PACKAGER_PROXY_URL` = its own public 8081 URL and the agent runs `npm install && npx expo start --port 8081`. The preview proxy no longer sends `x-forwarded-host` to Metro: Daytona appends its own host to it and Metro then fails every request with "Invalid URL" (`forwardsHost`, tested). Checked in the browser: the dialog, a project from the snapshot (made through the API without a brief, to spend no AI credits) opening as a phone with the starter screen, the Expo Go QR as `exps://8081-<id>…`, and Metro's Expo Go manifest giving public https bundle URLs. Not yet: a real AI build from a brief, scanning with a phone. Each mobile sandbox takes 10 GiB of the account's 30 GiB Daytona disk limit.)*

**Exit criteria:** a tester builds a 5-screen mobile app with navigation, previews it on their own phone, and the canvas matches the phone closely.

### Milestone 6 — Export, publish & business

**Goal:** users own their output and Lathe makes money sustainably.

- [ ] GitHub push/sync for web and Expo projects.
- [x] Download full source as zip. *(Done 2026-12-10: the project menu's "Download code" already zipped the sandbox through the agent (`/download/<ticket>`, without node_modules, build output and .git). The zip now leaves Lathe's editor plumbing out (`apps/web/server/src/agent/export-clean.ts`, tested): `data-oid` attributes, the preload script tag in the Next.js layout or Expo `+html.tsx` (and the `next/script` import when only Lathe used it), `public/onlook-preload-script.js`, and for Expo `lathe-oid-babel.js` and its `babel.config.js` entry. Checked on the real files of a mobile project: the cleaned copy has no Lathe markers, passes `tsc` and `expo export --platform web`. The agent is baked into the sandbox snapshots: rebuilt as `lathe-nextjs-v3` and `lathe-expo-v2` (`bun scripts/build-daytona-snapshot.ts [--expo]`; a fresh sandbox was checked to carry the new agent), so new projects get it; existing sandboxes keep their old agent. The old `lathe-nextjs-v2` and `lathe-expo-v1` snapshots still exist. Not clicked through in the editor this time (the web app wasn't running).)*
- [ ] Web publishing and custom domains (existing Freestyle flow, rebranded).
- [ ] Expo export ready for EAS Build / app store submission (docs + project config; building in Lathe is out of scope).
- [ ] Pricing based on measured costs (sandbox hours + AI tokens per active user). Working draft: Free / Pro ~$20–30 / Team ~$40–60 per seat — **validate against real cost data first**; no unlimited AI.
- [ ] Usage limits and metering for AI messages and sandbox time.
- [ ] Security review: sandbox isolation, agent token auth, project authorization on all routers.

**Exit criteria:** a project can leave Lathe (GitHub or zip) and build without Lathe; gross margin per paying user is positive.

### Milestone 7 — Private beta → launch

- [ ] Private beta with ~50 users across the four audiences.
- [ ] Track: time to first usable screen, time from sign-up to published site, share of users who never open Advanced, generation success rate, visual-to-code sync success, build success, export success, project completion rate.
- [ ] Fix the top issues from beta; landing page, docs, templates.
- [ ] Public launch.

---

## 6. Key risks

| Risk | Mitigation |
|---|---|
| AI designs look generic | Benchmarks + render/critique loop (M3) |
| Canvas ≠ real phone for mobile | Spike first (M4); Expo Go preview as source of truth; flag native-only code |
| Sandbox costs exceed subscription revenue | Auto-stop/archive, measure cost per user (M1), price from data (M6) |
| Running untrusted user code | Daytona isolation, server-only API key, per-sandbox tokens, security review (M6) |
| Divergence from upstream Onlook | Keep Lathe changes isolated; merge upstream security fixes regularly |
| Scope creep | Out-of-scope list in §3 is enforced until after launch |
| Building for designers while the primary audience is non-technical founders | D14 Simple-by-default; Milestone 2B guardrail (no new Figma-parity features until its exit criteria pass); usability tests with non-technical users after every item |
| Slow sandbox cold start loses first-time users | Real progress steps, pre-warmed sandboxes, < 10 s target (M2B item 6) |
| Redesign makes upstream Onlook merges painful | Restyle through design tokens and component wrappers where possible; keep editor logic (stores, parser, AI) untouched by UI work |
| Redesign drags on and blocks everything | Run it in parallel with M1; ship screen by screen behind the new design system rather than one big switch |

## 7. Open questions

- Confirm D14: merge Design and Autonomous into one workspace with a Simple/Advanced toggle?
- Stock photos for image replacement: which provider (Unsplash, Pexels), and is AI image generation still out of scope for V1 (§3)?
- Contact-form email delivery: which service (Resend, Postmark) and how to prevent spam?
- Apply for Daytona startup credits?
- Final pricing — after Milestone 1 cost data.
- Upstream sync: regular merges from Onlook, or a clean break after rebrand? (The UI redesign makes a clean break more likely.)
- Who designs the new UI: founder, freelance designer, or a design hire? Where are the mockups made?
- Use **latheai.app** now (and latheai.dev as a redirect if cheap); register **getlatheai.com** (plus trylatheai.com / uselatheai.com as redirects) and switch to it; later, try to acquire lathe.ai or lathe.com.
- Trademark attorney clearance search for "Lathe" in software and design services (classes 9 and 42) before spending on branding.
