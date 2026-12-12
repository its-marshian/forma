# User testing kit (Milestone 2B, item 10)

Goal: watch 5 non-technical people build and publish a site, find where they stall, and fix the
top issues before adding features. Repeat after each round of fixes.

## Who to recruit

- Runs, or helps run, a small business, club or side project (bakery, tutor, plumber, choir, shop).
- Has never built a website, or only filled in a template (Wix, Squarespace) once.
- Not a designer or developer. Mix of ages; at least one person who rarely uses a laptop.
- 45 minutes, remote or in person. Offer a thank-you (voucher or a free year of Pro).

## Before each session

- [ ] Fresh account, no projects, Pro **off** (so the custom domain upgrade step shows).
- [ ] Browser where Lathe has never run, or clear `lathe_onboarding_seen` and `lathe_workspace`
      from local storage, so the tour and tips show.
- [ ] Publishing and email set up on the test server (`NEXT_PUBLIC_HOSTING_DOMAIN`,
      `FREESTYLE_API_KEY`, `RESEND_API_KEY`), so tasks 5 and 6 work for real.
- [ ] Screen and audio recording on (with consent), PostHog session recording on.
- [ ] Note the time each task starts; the observer fills in the sheet below.

## Script

Say: *"We're testing the product, not you. There are no wrong answers. Please think out loud:
say what you're looking for, what you expect, and what surprises you. I can't help during the
tasks, but I'll answer questions at the end."*

Ask them to use their real business (or one they know well).

| # | Task (read aloud, don't name buttons) | Done when | Stop after |
|---|---|---|---|
| 1 | "Make a website for your business." | The site is built and they say it's theirs | 10 min |
| 2 | "Change the main headline to something you'd really say." | Headline changed | 3 min |
| 3 | "Change the colours so they feel like your brand." | Brand colours changed | 5 min |
| 4 | "Add a section where customers say nice things about you." | Testimonials on the page | 5 min |
| 5 | "You don't like the last change. Get the old version back." | Undone or restored | 3 min |
| 6 | "Check it looks right on a phone." | They find the phone screen / check | 3 min |
| 7 | "Make it so people can find you on Google with a good title." | Search & sharing saved | 4 min |
| 8 | "Put it online and send me the link." | Published, link shared | 5 min |
| 9 | "Send yourself a message through the contact form on the live site." | Email received | 4 min |

If someone is stuck for 2 minutes, give one hint ("Where would you look for…?"), mark it, and move
on after the stop time.

## Afterwards (5 min)

1. "What was the hardest part?"
2. "Was anything confusing or scary?"
3. "Would you publish this as your real website? Why / why not?"
4. "On a scale of 1–7, how easy was it?" (Single Ease Question)
5. "What would you pay for this per month?"

## Observation sheet (one per person)

| Task | Time | Done? (yes / hint / no) | Stalls: where and why (quote them) | Errors seen |
|---|---|---|---|---|
| 1 Build | | | | |
| 2 Headline | | | | |
| 3 Brand | | | | |
| 4 Testimonials | | | | |
| 5 Undo | | | | |
| 6 Phone | | | | |
| 7 Google | | | | |
| 8 Publish | | | | |
| 9 Form | | | | |

Also note: did they take the tour or skip it? Did they click a "What next?" suggestion? Did they
ever turn on Advanced?

## Analytics to pair with the sessions

Every step of the path sends a PostHog event, `journey_<step>` (`src/utils/analytics/journey.ts`).
No brief text or site content is sent, only counts and ids.

| Event | When | Properties |
|---|---|---|
| `journey_brief_submitted` | New website dialog creates the project | `briefLength`, `hasImage` |
| `journey_editor_ready` | Project opened with its screens | `screens` |
| `journey_tour_finished` / `journey_tour_skipped` | First-run tour closed | `step` |
| `journey_suggestion_clicked` | "What next?" chip | `id` |
| `journey_section_added` | Library section dropped | `section` |
| `journey_ai_change_undone` | "Undo this change" | |
| `journey_version_restored` | History → Go back | |
| `journey_brand_applied` | Brand panel change saved | |
| `journey_phone_fix_requested` | Phone check → Fix it | `issues` |
| `journey_site_details_saved` | Search & sharing → Save | |
| `journey_publish_started` / `journey_publish_failed` | Publish | `firstTime` |
| `journey_domain_wizard_step` | Custom domain wizard step shown | `step` |
| `journey_error_shown` | Any friendly error shown | `kind`, `context` |

Suggested PostHog funnel: `brief_submitted → editor_ready → (any edit) → publish_started`.
Existing events still count as edits: `user_send_message`, `style_action`, `edit_text_action`,
`insert_action`.

## After the round

1. List every stall from the sheets; group the same problem across people.
2. Rank by: how many people hit it × how badly it blocked them.
3. Fix the top 3–5 in `plan.md` before new features. Re-test the same tasks with new people.
