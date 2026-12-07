# Lathe — Startup Plan

> **Design it. Build it. It's already code.**
> Lathe is a visual development platform: people design web and mobile apps on a canvas or by talking to AI, and every design *is* the real source code. No designer → developer handoff.

Last updated: 2026-12-07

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
| D3 | **Two modes, one project:** Designer mode (visual) and Autonomous mode (AI chat) edit the same code; switching modes never forks the project. | ✅ Decided |
| D4 | **Code access:** simple visual experience by default, full code view/editing always available. | ✅ Decided |
| D5 | **V1 targets: web apps/websites + mobile apps.** Most users are building mobile apps. | ✅ Decided |
| D6 | **Mobile stack:** Expo (React Native) + Expo Router + NativeWind. Rendered on the canvas via Expo's web build; tested on a real phone via Expo Go. Go/no-go after a spike (Milestone 4). | ✅ Decided, pending spike |
| D7 | **Leave CodeSandbox → Daytona** for sandboxes ($200 free credit, ~$0.17/hr for 2 vCPU/4 GB billed per second, auto-stop, open source so it can be self-hosted later). | ✅ Decided |
| D8 | **Daytona integration design:** a small agent inside each sandbox (extending `apps/web/server`) that the browser talks to through a per-sandbox token. The Daytona API key stays on the server only. Chosen over relaying every file operation through the Next.js server (slower, and serverless functions can't hold long-lived connections). | ✅ Decided |
| D9 | **Keep the existing stack** (MobX, CodeMirror, tRPC, Supabase, Drizzle, OpenRouter). No rewrites to Zustand/Monaco/etc. | ✅ Decided |
| D10 | **Compete on output quality**, not feature count. AI design quality is a first-class engineering problem with benchmarks. | ✅ Decided |
| D11 | **New Lathe UI/UX.** Start from Onlook's UI (`packages/ui` and the editor components) but redesign it significantly: Lathe's own visual identity, design system, editor layout and flows built for non-technical users. Reuse the underlying primitives (Radix, Tailwind, shadcn-style components) and editor logic; change what users see and how they move through the product. | ✅ Decided |
| D13 | **Brand direction: "Oxide + Machinist", dark by default.** *Machinist:* precise graphite editor chrome kept **neutral grey** (designers must judge their own colors against it), near-square radius, mono readouts (W/H/X/Y). *Oxide:* the **temper band**, the heat-tint colors of steel turned on a lathe (straw → bronze → copper → violet → blue), used only for signature moments: logo, AI activity, publish. **Straw** `#e8c268` is the single UI accent (selection, primary action, focus); safety orange for warnings. Type: **Archivo** (UI; 125% width for display via `font-display`) + **JetBrains Mono**. Replaces the first "warm & friendly" pass (ember/cream/Figtree/Fraunces), rejected as too generic. Light theme defined but stays off (`forcedTheme="dark"`). Later: custom wordmark and a licensed display face. | ✅ Decided 2026-12-07 |
| D12 | **Name: Lathe.** A lathe shapes raw material directly into the finished object, just as the product turns a design directly into the real app. Primary domain **getlatheai.com** (registry lookup showed it free on 2026-12-07; not yet bought). Chosen over Forma (clashes with Autodesk Forma, a design product), Hewn (pending "HEWN AI" US trademark for software and design services) and Knit (crowded with other software companies). | ✅ Decided, pending trademark check and domain purchase |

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

- [ ] Buy **getlatheai.com** (and the redirect domains); book the trademark clearance search for "Lathe"; secure matching social handles and app store name.
- [ ] Keep `LICENSE.md` (Apache-2.0) and upstream copyright; add a `NOTICE` stating Lathe is derived from Onlook and that files were modified.
- [ ] Replace Onlook name/logo/domain across the app (~88 code references, marketing pages under `apps/web/client/src/app/*`, `messages/*.json` for all locales, OpenRouter `X-Title`/`HTTP-Referer` headers in `packages/ai/src/chat/providers.ts`, package `author`/`homepage` fields). *This is a text-and-logo swap only; the full visual redesign happens in Milestone 2.*
- [ ] **Host our own preload script** — the parser currently injects a script loaded from Onlook's GitHub CDN (`cdn.jsdelivr.net/gh/onlook-dev/...`). Serve it from a Lathe-controlled URL.
- [ ] Move `OPENROUTER_API_KEY` reads into `@/env` validation.
- [ ] Decide on `imageRouter` (`routers/image.ts`): mount it in `root.ts` or delete it.
- [ ] Discard the line-ending-only fixture changes; add a `.gitattributes` so Windows checkouts don't break parser tests.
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
- [ ] Restyle the existing components (button, input, dialog, dropdown, tabs, sidebar, color picker, etc.) to the new system; keep the Radix primitives underneath. *(Started: button (now has a visible focus ring), input, dialog, dropdown, popover, tooltip.)*
- [ ] Add new components the redesign needs.
- [ ] Document components in Storybook (already set up in `apps/web/client`).

**Screens**
- [ ] Editor shell redesign (`app/project/[id]/_components`): top bar, left panel (layers, pages, components, assets), right panel (properties), editor bar, bottom bar.
- [ ] Clear switching between Designer mode, Autonomous mode and code view, all on the same project.
- [ ] Simplified properties panel for non-technical users: plain-language labels and visual controls instead of CSS terms, with an "advanced" toggle for full control.
- [ ] Hide code by default for new users; one click to reveal.
- [ ] Onboarding: start from a prompt, a template, or a reference screenshot/URL; first-run guided tour.
- [ ] Dashboard and project management (`app/projects`).
- [ ] Marketing site and pricing page (`app/_components`, `app/pricing`, etc.).
- [ ] Device frame UI that will also serve phone frames in Milestone 5.
- [ ] Accessibility pass (keyboard navigation, contrast, focus states) — WCAG 2.1 AA.
- [ ] All new user-facing text in `messages/*.json` (i18n), not hardcoded.

**Exit criteria:** no screen still shows the original Onlook look; 5 non-technical testers complete the core journey (sign up → design a page → preview → publish) without help.

### Milestone 3 — AI design quality

**Goal:** a non-technical user can produce a web app that looks professionally designed.

- [ ] **Design benchmark suite:** 50–100 prompts across landing pages, dashboards, SaaS apps; stored with scoring rubric.
- [ ] **Render → screenshot → critique → refine loop** in the AI agent (spacing, alignment, hierarchy, contrast, responsiveness, runtime errors).
- [ ] Improve system prompts and design-system generation (tokens: colors, type scale, spacing, radius) in `packages/ai`.
- [ ] Click-to-edit AI: selecting an element and asking for a change produces a scoped patch, not a regeneration.
- [ ] Add tests for editor managers and tRPC routers (currently very thin in `apps/web/client`).

**Exit criteria:** benchmark scores tracked on every prompt/model change; 5 non-technical testers each build a multi-page web app without help.

### Milestone 4 — Mobile spike (go/no-go)

**Goal:** prove the Expo approach works inside Lathe before committing to it.

- [ ] Expo + Expo Router + NativeWind template in a Daytona sandbox.
- [ ] Render the Expo web build on the canvas.
- [ ] Click a `Text` element, change its color in the style panel, confirm the `className` change lands in source.
- [ ] See the same change on a real phone through Expo Go (verify tunnelling from the sandbox works).

**Exit criteria:** all four steps work → proceed to Milestone 5. If canvas rendering or phone preview fails → reassess mobile approach before going further.

### Milestone 5 — Mobile apps in V1

**Goal:** design a mobile app in Lathe and run it on a phone.

- [ ] Inject the preload script for Expo's web build (`packages/parser/src/code-edit/layout.ts` currently assumes Next.js `layout.tsx`).
- [ ] Map react-native-web DOM back to RN components (`View`, `Text`, `Pressable`, `Image`, `ScrollView`) in the preload script and layers panel.
- [ ] RN component palette in the insert panel.
- [ ] Expo Router support in the pages manager (`editor/pages/helper.ts`).
- [ ] Phone frames on the canvas (using the device-frame UI from Milestone 2): device sizes, safe areas, status bar.
- [ ] Mobile-specific AI prompts, examples, and typecheck against Expo.
- [ ] Expo Go QR code preview in the editor.
- [ ] Clearly flag native-only modules that can't render on the canvas.
- [ ] Extend the design benchmark with mobile prompts.

**Exit criteria:** a tester builds a 5-screen mobile app with navigation, previews it on their own phone, and the canvas matches the phone closely.

### Milestone 6 — Export, publish & business

**Goal:** users own their output and Lathe makes money sustainably.

- [ ] GitHub push/sync for web and Expo projects.
- [ ] Download full source as zip.
- [ ] Web publishing and custom domains (existing Freestyle flow, rebranded).
- [ ] Expo export ready for EAS Build / app store submission (docs + project config; building in Lathe is out of scope).
- [ ] Pricing based on measured costs (sandbox hours + AI tokens per active user). Working draft: Free / Pro ~$20–30 / Team ~$40–60 per seat — **validate against real cost data first**; no unlimited AI.
- [ ] Usage limits and metering for AI messages and sandbox time.
- [ ] Security review: sandbox isolation, agent token auth, project authorization on all routers.

**Exit criteria:** a project can leave Lathe (GitHub or zip) and build without Lathe; gross margin per paying user is positive.

### Milestone 7 — Private beta → launch

- [ ] Private beta with ~50 users across the four audiences.
- [ ] Track: time to first usable screen, generation success rate, visual-to-code sync success, build success, export success, project completion rate.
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
| Redesign makes upstream Onlook merges painful | Restyle through design tokens and component wrappers where possible; keep editor logic (stores, parser, AI) untouched by UI work |
| Redesign drags on and blocks everything | Run it in parallel with M1; ship screen by screen behind the new design system rather than one big switch |

## 7. Open questions

- Apply for Daytona startup credits?
- Final pricing — after Milestone 1 cost data.
- Upstream sync: regular merges from Onlook, or a clean break after rebrand? (The UI redesign makes a clean break more likely.)
- Who designs the new UI: founder, freelance designer, or a design hire? Where are the mockups made?
- Register **getlatheai.com** (plus trylatheai.com / uselatheai.com as redirects); later, try to acquire lathe.ai or lathe.com.
- Trademark attorney clearance search for "Lathe" in software and design services (classes 9 and 42) before spending on branding.
