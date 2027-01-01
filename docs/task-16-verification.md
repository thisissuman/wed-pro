# Task 16 verification evidence

4 October 2026. **Production Free Beta release is live; readiness assessment is complete with the documented extended/manual limits.** Tasks 01–15 are implemented. The user authorized shared-target migrations/dedicated test fixtures, commit/push to the existing codex branch, and Vercel Preview configuration. PR #20 was subsequently merged with explicit user authorization; see the final release evidence below. Real Android/iPhone, real-user Auth and WhatsApp are the user's manual checks.

## Verified environment and data boundaries

Working checkout `/Users/kira/wed-pro`, branch `codex/royal-3d-loading-optimization`; Node 22.15.0/npm 10.9.2 on macOS. The final authenticated/public browser runs use a copied production build at `http://127.0.0.1:3102` with private provider configuration and an explicit matching site origin. The user's port 3000 is untouched. The isolated workspace uses `next build --webpack` because Turbopack refuses its external node_modules symlink; normal repository Turbopack production builds pass.

Supabase project `kbwkvbwdxstwsfgkpwbp` is the explicitly authorized **shared production/test** target. Two dedicated accounts are loaded privately from `.env.local`; neither test creates users, changes passwords nor deletes personal invitations. Guards require exact target confirmation and empty dedicated owners. The database suite serializes fixtures; browser tests clean up only UUIDs/public IDs they generated. All test-created PNG/WAV assets are disposable, with no personal uploads. Browser traces/authentication screenshots are disabled.

Five migrations were applied through Supabase MCP after inspecting history/schema/grants and preparing a preservation export:

1. `20261004060250_private_drafts_and_published_snapshots.sql`
2. `20261004060252_publish_readiness.sql`
3. `20261004060253_atomic_invitation_quota.sql`
4. `20261004060822_harden_timestamp_and_snapshot_index.sql`
5. `20261004061209_nonretryable_revision_conflicts.sql`

Repository versions match MCP-assigned history; applied SQL contents were not rewritten. Seven earlier migrations are also reconciled. Private pre-migration export `/private/tmp/wed-supabase-preservation-oVWAiP/pre-migration.json` has file mode 0600/directory 0700; it preserves invitation documents and prior schema metadata, **not a full Auth/disaster-recovery backup**. Original five invitations/three published snapshots retained their content/link digest `59a2b59969fbb8154da827b36603f5bf`; all three backfilled snapshots matched original content/slug/template. A later read after browser fixture cleanup again found five invitations, three public copies and zero dedicated-test invitations. Preserve private/public boundaries in additive fixes or compatible code rollback.

Cloudinary Admin authentication, both **signed** presets and actual **fixed-folder** owner/invitation paths are confirmed. Generated PNG/WAV uploads passed real app signing, direct upload and metadata completion. Existing media and provider presets were unchanged. Server credentials/presets/folder mode plus explicit canonical origin are now saved to **Vercel Preview only**. The public cloud/Supabase variables existed already. The new site variable briefly included Production during UI entry and was immediately corrected to Preview before any deployment; no production build/redeploy was triggered.

## Verification fixes

- Stale custom SQLSTATE 40001 caused a real PostgREST retry loop instead of a prompt conflict (18,180 repeated entries in the investigated window). The additive migration now uses PT409/HTTP 409, preserving function bodies/ownership/grants. Client reconciliation accepts PT409 and legacy 40001. Supabase documents this in its [retry-loop troubleshooting guide](https://supabase.com/docs/guides/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b).
- Hardened timestamp search_path, added the public-snapshot owner FK index and corrected profile-policy initplan findings. Intentional owner-authorized SECURITY DEFINER RPC warnings remain; leaked-password protection is disabled and needs human Auth review.
- Corrected React lifecycle/lint findings without disabling rules; navigation busy refs, recovery unmount guards, invitation-scoped validation/action state and stable lazy runtime component selection now pass.
- Updated Next.js/matching lint config to 16.3.8 and compatible security dependencies without force. Kept active shadcn CSS, Radix, Framer Motion, crop/audio consumers and immutable/uncertain legacy media.
- Upload JSON origin checks use HTTP Host authority rather than Next's internal localhost hostname. Bytes bypass Next; signing and completion retain authentication/ownership and bounded JSON requirements.
- Cinema SSR opener remains disabled until lazy runtime handlers hydrate; slow-chunk WebKit coverage now exercises this boundary rather than losing the first tap.
- Browser Back from a client-entered editor initially bypassed the late popstate guard. A root layout-effect dispatcher now registers before Next’s passive listener; the editor supplies/clears its active handler, preserving Next history state. All eight affected Back/internal-navigation cases pass after the fix across desktop/mobile Chrome/WebKit.
- Real mobile editor testing found min-content expansion from 320px to 486px, displacing fixed action/dialog controls. Explicit bounded mobile grid tracks fixed it. Unpublish is available on mobile; retry/remove targets are at least 44px.
- Shared field names reference only the visible label; errors/helpers are descriptions instead of silently changing field names. Audio file inputs now have unique labels/descriptions, error alerts and appropriate keyboard behavior.
- Removed the confirmed-unused unsigned-preset getter and unused CI test-user variables. Legacy provider settings remain for old deployment compatibility until an authorized production rollout.

Initial failed runs are not counted as passes. Mobile overlap failures were fixed and rerun. Audio tests initially matched Next's empty route-announcer alert; they now scope assertions to the editor. Private owner notFound() may return streamed HTTP 200 after headers start; tests assert the 404 boundary, no private content, and explicit upload 403. Public unpublish still asserts HTTP 404. Starter error coverage exposed changing accessible field names and was rerun after the label fix.

## Commands and results

| Command/check | Result and limits |
| --- | --- |
| `npm ci --no-audit --no-fund --fetch-retries=1 --fetch-timeout=20000` | Clean lockfile install passed, 711 packages; no forced upgrades. |
| `npm run lint`, `npm run typecheck`, `npm run build` | Pass on the current implementation; normal repository production build uses Turbopack. |
| `npm run validate:royal-3d-assets` | Pass: 483 frames, six decor, seven stills, three film/poster pairs. |
| `npm run test:contracts` | 20 passed: actual React queue drain/coalescing/duplicate prevention/edit-during-publication/failure/retry/route switch/navigation/discard/recovery; readiness/URL/date/share/upload/static boundary helpers. Controlled RPC responses are not database substitutes. |
| `node scripts/run-live-verification.mjs --allow-shared-target` | Five live two-owner database cases passed: RLS/private SELECT and forged/direct writes/RPC refusal, trusted publish validation, revision races/frozen snapshots/stable links, RLS-hidden slug collisions, concurrent total quota/idempotency. |
| `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3102 npm run test:e2e -- --workers=2 --output=/private/tmp/wed-final-public-results` | **185 passed**, no failed/skipped cases, 3.0 minutes after the history-boundary fix. Desktop/mobile Chrome, Firefox, desktop/mobile WebKit against the production build. |
| `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3102 node scripts/run-live-verification.mjs --allow-shared-target --browser` | **40 distinct authenticated cases pass across runs**: the combined run passed 38 and exposed two Chrome Back failures; after fixing the early dispatcher, all eight affected Back/internal-navigation cases passed (1.2 minutes). The remaining cases were not unnecessarily repeated. |
| Live diagnostic `node provider-check.cjs` in isolated private tooling | 11 groups passed: test login/creation/private boundaries/revision/quota plus upload auth/owner/declared-size/tampered-ticket and generated PNG/WAV signing/upload/completion. Generated fixtures removed. |
| `npm audit --omit=dev --json` | Zero production advisories. |
| `npm audit --json` | Nine high-severity development-tool packages remain in braces/micromatch/fast-glob and dependent ESLint/shadcn/ts-morph chains. No compatible complete remedy reported; no breaking downgrade/force used. |
| Impeccable source detector on edited fields/editor/uploads | No findings. Earlier global bounce warning was the reduced-motion rule disabling bounce, not an active animation. This is not a complete WCAG certification. |
| `git diff --check`, focused cleanup/consumer review | Passed; all templates/active upload/maps/focus dependencies/dynamic assets preserved. |
| GitHub Actions / fresh Vercel Preview | Commit `97e8f20`: [Actions run 37185528643](https://github.com/thisissuman/wed-pro/actions/runs/37185528643) passed; [Vercel deployment FqC5XKethh7wHxr94A8uwEDAxRDD](https://vercel.com/thisissumans-projects/wed-pro/FqC5XKethh7wHxr94A8uwEDAxRDD) Ready. Follow-up selection fix is gated by the same CI/Preview checks. |

Public coverage includes template loading/openers/preloads/skip/reveal/reduced motion, music targets, 320/360/1280px layouts, both studio themes, long-heading stress, Royal/Floral gallery keyboard/focus/Escape and immutable media/cache/range/no-auth-cookie behavior. Batched temporary screenshots were inspected without baseline snapshots. Cinema gallery remains its existing static grid. No claim of full visual/accessibility certification or hardware behavior.

Authenticated coverage includes real template selection, permissive private autosave/reload, owner preview versus public HTML/OG metadata, republish/unpublish/re-publish stable links, edits during delayed publish response, failed save internal navigation/reload recovery, cropped image/audio cancellation/failed confirmation/retry, actionable starter errors and second-owner private editor/preview/upload refusal. The Back case verifies cancel/discard/recovery clearing in each browser profile. Fixture media progress only completes after metadata confirmation.

## Readiness and remaining human/extended cases

**Configured Preview is available for device testing; not yet a public-beta production release.** The older main deployment still uses incompatible direct database writes/public working reads. Corrected source is on PR #20's branch; do not restore insecure database policies. Matching production code/configuration must be released later with explicit merge/deployment authorization.

Pending user checks:

1. On actual Android Chrome and iPhone Safari, use dedicated accounts/disposable invitations. Check all three designs, keyboard/action visibility, narrow widths, enlarged text/rotation, crop/dialog/gallery/scratch skip/reveal and tap-first music.
2. Exercise save/reload/publish/private edit/republish/unpublish and photo/audio cancellation/retry on the HTTPS preview. Record device/browser and failures. Vercel Preview protection may require authorized Vercel access; do not disable it automatically.
3. The user will check real-user signup/OAuth/recovery and redirect allowlists. Seeded dedicated-user password sessions do not prove those flows.
4. The human will check actual WhatsApp image/title/link/cache behavior on a publicly accessible disposable invitation after an authorized release. The agent has sent no messages or social shares.
5. Before public launch, rotate the Cloudinary secret: Vercel’s import briefly displayed it in one tool response in this private chat; it was masked thereafter and never written to Git. Credential rotation is a user action, not performed by the agent. Also review Cloudinary account storage/cost/rate limits and abandoned-media operations, old unsigned preset exposure, Supabase leaked-password protection and development-tool advisories. Signed presets do not enforce product byte ceilings before provider storage.

Extended cases remain unverified rather than blanket-passed: all legacy marker/normalization variants, above-cap existing-account fixtures, suffix exhaustion, browser termination/Forward/multiple tabs/storage failure, all media formats (including real HEIC/M4A)/actual oversized remote assets, Admin rate ceilings, 200% zoom/Indic content/full screen-reader matrix and constrained hardware performance. The longer checklist remains in pending-verification.md. No unavailable case is represented as a device/provider pass.

Use appropriate checks after changes; the implementation-only deferral is over. Keep the manual release gates open until their owner records evidence.

Preview access observation: the branch alias redirects unauthenticated HTTP clients to Vercel SSO (302). Preview protection is preserved. Device testing requires authorized Vercel access; WhatsApp/public-crawler behavior must be checked on a public origin after an authorized release. No protection bypass token was extracted or protection disabled.

## Preview handoff follow-up

Stable device-test URL: https://wed-pro-git-codex-royal-3d-loading-becb6f-thisissumans-projects.vercel.app/ . PR #20 remains open. HTTPS Chrome login, template selection, private editor load, return to Dashboard and sign-out passed. Initial inactive controls responded after hydration/fresh navigation; no persistent navigation defect was established. The exact generated invitation `ea9b8960-4991-412d-8cc2-222ba3cc6fd4` was removed; no media was uploaded/saved there. The HTTPS file-chooser upload remains unverified because the Chrome extension lacks “Allow access to file URLs”; protection/extension permissions were not changed. Local real-provider PNG/WAV upload/cancellation/recovery passes remain valid.

An anonymous selection on the immutable Preview exposed Supabase's normal AuthSessionMissingError being displayed as a creation failure. Template selection now redirects that specific missing-session case to login while retaining real auth/network errors. Added a real-browser regression: all five public profiles pass on the rebuilt normal Turbopack production server (`3103`); authenticated template creation still passes on that build. The existing 37 desktop public cases also passed on Turbopack before this small fix. Removed the remaining single-template empty-dashboard wording. Lint, typecheck and production build pass after these changes. Total distinct public scenarios now cover 190 profile cases across runs; the new five are explicitly separate from the previous 185-case combined run.

GitHub Actions emitted platform notices about action Node-runtime/Ubuntu runner transitions; app Node 22 and the actual job passed. These are operational notices, not product failures.

## Publish-checklist presentation follow-up

User clarified that the existing requirements should remain mandatory. The attempted optional-validation source/test edits were fully reverted and the unapplied migration removed; no database change occurred. Only the editor checklist presentation changed: compact warm-gold card, section labels, plain-language venue/RSVP messages, full-width field actions with visible focus, and shorter demo-content acknowledgement. Lint, TypeScript, all 20 existing contract tests and production build pass. The sandboxed build stalled and was stopped; the permitted unsandboxed production build passed. Live visual/device confirmation of this small presentation change remains pending; existing template designs, validation conditions and publication boundary are unchanged.

## Authorized production release

On 4 October 2026 the user reported the Preview looks good, then explicitly authorized production configuration, merging PR #20 and deployment. The user elected to retain the current Cloudinary secret despite the documented private tool-response exposure; no credential was rotated. Device/browser/Auth specifics were not supplied, so this acceptance is not represented as independently measured device coverage. Production WhatsApp behavior remains a human post-release check. Run appropriate checks after changes; retain the explicit extended-case/provider operational risks. No new migration or personal invitation/media operation is part of this release.

## Production outcome — 4 October 2026

PR #20 squash-merged to `a67c210180b82c99bdad6564b164dce3c0c5dcea` at 18:10 IST. Vercel deployment `8hNHkPS4B2rpEchMqiuE3tVBhvvo` is Ready and serves https://wed-pro.vercel.app. [PR CI 37202818414](https://github.com/thisissuman/wed-pro/actions/runs/37202818414) and [main CI 37202942048](https://github.com/thisissuman/wed-pro/actions/runs/37202942048) pass. Production now uses the matching private working/published-snapshot RPC client; the older incompatible deployment is replaced.

Production Cloudinary key/secret, signed image/audio presets and fixed folder mode are scoped to Production and Preview. Production-only NEXT_PUBLIC_SITE_URL is https://wed-pro.vercel.app; the Preview value is preserved. Values stayed masked, and no credential was rotated or printed. A transient Development scope on the API-key setting was corrected before deployment; its final scope is Production/Preview. No database migration/personal-row change was part of this release.

Post-release checks passed:

- Four existing desktop Chrome free-beta browser cases: homepage/demo, anonymous dashboard protection, picker preview and anonymous selection/login destination.
- All three public template routes returned 200; an existing public snapshot returned 200 with the Production canonical OG URL. Public data was read only.
- A generated UUID under the empty designated secondary test account loaded through the authenticated Production editor. Anonymous signing returned 401 and cross-origin signing returned 400.
- Actual signed PNG and silent WAV upload plus provider metadata completion passed against the Production endpoints. Only the two generated drafts/assets were deleted by recorded IDs; no personal data was used as disposable fixtures. The private check script and fixture ledger stay outside Git in /private/tmp.

Verdict: released for a small Free Beta with user acceptance and recorded limits. The automated/deferred phase is closed; normal appropriate-checks-after-changes workflow resumes. Real WhatsApp delivery/cache behavior remains the user's post-release check; broad hardware/Auth/legacy/media-format/screen-reader/provider operational coverage and the nine development-tool advisories remain explicit follow-ups. User acceptance is not represented as independent real-device evidence. Compatible app rollback must retain the RPC/snapshot boundary; do not restore the older insecure schema/client.

## Ruby Royale local verification — 31 December 2026

The fourth design is available at `/preview/ruby-royale` in this branch. It uses original compressed portrait and velvet artwork, a tap or keyboard reveal, the existing audio library with explicit play, and a wedding-day Google Calendar link. The previous Production release above covered the original three designs.

- Clean install, lint, TypeScript, production build, Royal asset validation, 20 contract tests and the full 45-case mobile Chrome suite passed. Another 28 Ruby cases passed on desktop Chromium, Firefox, WebKit and mobile WebKit profiles. These include the picker, animated opening, date and calendar URL agreement, five events, RSVP destination, narrow widths, both studio themes, reduced motion and gallery keyboard focus. Browser checks used a local production build on port 3118.
- Inspected the opener, portrait, calendar, schedule and picker in Chromium. Verified picker card fit at 320, 360, 390, 768, 1024, 1100 and 1300 pixels. A synthetic server render with the font loader stubbed checked editor bypass, suppressed music, a Devanagari name, invalid and missing dates, the 2028 leap day, empty gallery, hidden story and unsafe image and RSVP inputs.
- A disposable in-memory PGlite database with stubbed Supabase roles and identity applied the full migration chain. Ruby creation, owner identity, invalid ID rejection, legacy mapping, retry at quota, fourth draft rejection and anonymous denial passed. The [new migration](../supabase-db.md#ruby-royale-rollout) still needs an authorized hosted rollout.
- Authenticated editor and publication tests now include Ruby Royale. Running them on an authorized migrated target, physical device checks, actual WhatsApp sharing and external calendar completion remain pending. No hosted data or deployment changes were made.

### Ruby Royale film follow-up

The [film and envelope](invitation-opener-guide.md#ruby-royale-film) supersede the original static portrait. Local Chromium showed the full 8.79-second reveal, timed names, final frame, Escape bypass, replay and skip. Inspected the lifted note at phone width and corrected the paper extending past the lace. The local MP4 returned HTTP 206 for bytes 0–99 of 2,036,761.

The production build, lint, TypeScript, Royal asset validator, 20 contract checks and 45 mobile Chromium checks passed. Reduced-motion and gallery cases passed across the five browser profiles. Firefox reused decoded media in the initial failure simulation and a subsequent click raced picker animation. After separating the network outage into a fresh context and waiting for card motion to finish, both targeted cases passed on all five profiles (10/10). Playback assertions run where the browser reports H.264 support. Physical devices and hosted publication remain unverified. Third-party media redistribution permission is unconfirmed. This update is local only.

### Ruby Royale section and motion revision

This revision supersedes the earlier Ruby checks for five events and a WhatsApp response. The demo and new Ruby drafts omit both. Inspected the film, family line, scratch and tap reveal, rounded paper lifting out of the lace pocket, blended silk edges, four scroll-driven month turns across a year boundary, selected-day glitter, both demo portraits, story, Google Maps preview and closing countdown in local Chromium at 390 × 844. The demo now looks up The Oberoi Rajvilas by name and address. The original approximate coordinates placed the map away from the named venue.

A disposable PGlite instance applied all seven migrations with synthetic roles and identity. The Ruby draft published with empty events and no RSVP number and returned a public snapshot. The same content sent to a Royal draft failed publication even when its input claimed the Ruby template ID. All three earlier templates still reported event and RSVP issues. Hidden unsafe links, owner identity, retries, cap, anonymous denial and legacy mapping checks passed.

WebKit initially moved keyboard focus from the open photo gallery into the underlying Google Maps frame. Ruby now hides the frame while an inline dialog is open and restores it on dismissal. The browser suite checks both states and focus return.

Final local checks passed on the production build served on port 3118. Lint, type checking, the Royal asset validator and all 21 contract tests passed. All 46 mobile Chromium cases passed, plus 32 Ruby cases across mobile WebKit and desktop Chromium, Firefox and WebKit. Physical devices and hosted signed portrait uploads were not exercised in this revision. Both [Ruby migrations](../supabase-db.md#ruby-royale-rollout) remain local, and third-party film and artwork redistribution permission remains unverified.

### Ruby Royale names and interactive glitter

The opening now shows only the names over the film. The greeting moves to the letter, which rises over 1.85 seconds. The scrolling calendar replaces the former scratch date. The local production build on port 3118 included the new working-tree paper portrait sequence. All eight Ruby Royale mobile Chromium tests passed. A separate 390 × 844 check verified a tap burst, glitter during scrolling, the portrait progress indicator at 65%, and Skip reaching the letter. The existing development server on port 3000 stayed on the cover during automation. Physical devices remain unverified.

### Replacement scroll portrait

Replaced the previous local assembly with 100 frames sampled from the supplied 10-second clip ending in `1d9388f0`. All 100 WebPs decoded at 720 × 1280. Inspected the transition, early and final portraits and backward scroll at 390 × 844. Corrected the 80px studio header offset on film completion and moved Skip away from faces. The production build, TypeScript build check, lint and all 18 Ruby Royale tests passed across the mobile Chrome and WebKit profiles. The new checks cover the automatic handoff where H.264 playback is supported, scroll progress, Skip and the reduced-motion poster. Local checks only.

Removed frames 15–19 from the previous scroll sequence and resampled the retained footage into 100 frames in assembly-v3. Compared all new frames against the five omitted WebPs and inspected the join in both scroll directions at 390 × 844. The local production build and both mobile Chromium and WebKit transition tests passed.

Correction for assembly-v4 supersedes the five-frame cut. Restored original frame 15 and retained all original frames through 15 and from 20 onward byte-for-byte. Four motion-interpolated frames bridge the gap. Verified all 100 decode, checked that none match excluded originals 16–19, and inspected forward and reverse scroll in Chromium. Intermediate frames have some motion softness when paused. The build and four targeted mobile Chromium/WebKit checks passed.

### Ruby Royale editor and sharing

Ran an isolated production build against a disposable local Supabase stack with all seven migrations, synthetic accounts and real Auth, REST, PostgreSQL and publication RPCs. No hosted database changes. The initial picker test matched both validation actions and an accordion with the same name. Scoping it to expandable buttons resolved the ambiguity.

- All 12 Ruby editor cases passed across desktop and mobile Chromium and WebKit. Covered picker selection, blocking incomplete drafts, sample acknowledgement, leap-day date, greeting, venue, private save/reload/preview, publication, public content and metadata, stable republish, unpublish/404, restored publication, Copy Link and the WhatsApp draft. Verified that unpublished name edits never enter the Ruby share text. Both portrait crops reached the guest page with simulated Cloudinary responses.
- Six supplementary Chromium checks passed using a temporary copy of the recovery tests with Ruby as the fixture template on desktop and mobile. Covered failed saves, retry, reload recovery, navigation cancellation/discard and delayed publish with newer private edits.
- The five two-owner database checks, 21 contract cases, type checking, lint and production build passed. Confirmed zero remaining invitations and snapshots before disposing of the local stack.
- Browser sessions used authenticated test cookies. Clipboard writes were intercepted. No WhatsApp message was sent. Physical device behavior, real portrait delivery through Cloudinary, WhatsApp caching and the two hosted migrations remain outside this run.

### Ruby Royale personal animation isolation

Local production build, typecheck, lint, 21 contract checks and 18 mobile Chromium/WebKit Ruby demo checks passed. The old static URL and malformed ticket returned 404. A local simulated published snapshot served all 100 byte-identical frames and excluded a different invitation ID. Invalid numbers and expired or malformed paths returned 404. Both browser engines passed scrolling to the end, skipping to the letter and reduced-motion poster checks. A separate Chromium test intercepted authentication and draft creation and verified reserved and ordinary picker IDs. No real draft was created or published. Production bundling, actual guest links and device playback remain unverified.

PR #22 initially stopped at Chromium installation on Ubuntu 26.04. Pinned CI to Ubuntu 24.04 and supplied explicit route parameters for pre-build type checking. Local TypeScript and targeted ESLint passed.

### Temporary Ruby Royale default animation

The demo and all Ruby invitations now use the 100 public assembly-v4 frames. This supersedes the earlier invitation-only display rule. Replace these personal frames with a generic animation before wider release. All files matched the private originals. Targeted ESLint and two local mobile Chromium checks passed for reduced motion, animation loading and skipping to the letter.

### Ruby opening and guest footer polish

Removed the two visible Ruby skip controls by request. Replay, ordinary scrolling, film failure recovery and reduced motion remain available. Guest routes now omit the studio navigation offsets. TypeScript, lint, 21 contracts and the production build passed. Parallel dev runs showed intermittent WebKit opener, gallery, media and focus failures. All 18 Ruby cases passed serially on the optimized build in mobile Chromium and WebKit, including reverse scrolling and music control. A simulated published guest snapshot at 393 × 698 had zero body bottom padding and a footer edge within 0.2 CSS pixels of the viewport bottom in both engines. Audio time advanced after opening. Physical phones and production links were not tested.

### Venue pin resolution

Local TypeScript, ESLint and 24 contract checks passed. A temporary editor fixture in Chromium and WebKit verified identical preview and destination parameters, direct links, pasted pairs, simulated short-link success and failure, stale replies and clearing. The local endpoint returned 400 for an unrelated domain and 401 for a signed-out short-link request. No real Google share URL, provider-backed save, published guest navigation or physical device was verified for this change.

### Ruby scroll timing

Ruby guest pages and full previews now trigger reveals 18% inside each viewport edge, capped at 150 CSS pixels. Photos and captions enter independently. Embedded editing and reduced motion show static content. TypeScript and targeted ESLint passed. Four targeted local mobile Chromium/WebKit tests passed after waiting for opener focus, including letter reversal, partial opacity during portrait and story entry, re-entry from above and switching to reduced motion. Physical phone timing remains unverified.

The slower Ruby letter reveal passed local mobile Chromium and WebKit checks for partial lift, full opening, reverse movement and reopening.

### Ruby couple portrait videos

Decoded all 200 square WebPs (3,485,976 bytes combined) and inspected circular mobile captures at the start, middle and close-up of both clips. Six targeted Chromium/WebKit checks passed on the local dev build, covering forward and backward frames, reduced motion, letter reversal and story reveal timing. TypeScript and lint passed. No live device or deployment check.

### Ruby film replay

Reproduced playback restarting with the viewport still 420px down the page. Replay now returns the opening to view before playback. Four local Chromium and WebKit mobile tests passed for two consecutive restarts and failed film recovery.

### Sealed letter and dance handoff

Inspected the closed, opening and open envelope at 390 × 820. TypeScript, targeted ESLint and eight local Chromium/WebKit mobile cases passed for letter reversal, film errors, replay, fading into the hero, delayed automatic scrolling and manual interruption. No physical phone or live deployment check.

Ruby swipe hint — verified the animated gold pointer at 390 × 844 in local Chromium and checked that the hint fades out on scroll. TypeScript and targeted ESLint passed.

Ruby portrait framing v2 — re-exported both original clips with a wider crop and softened side extensions. All 200 WebPs decoded at 576 × 576. Inspected mobile Chromium captures at 393 px viewport width, retaining the original 297 px circles.

### Ruby Royale optional reception

TypeScript, ESLint, the production build, 28 contract tests and 12 local Playwright cases passed. The browser run covered the animated calendar and reduced motion at 320, 360 and 1280 px in mobile Chromium, desktop Chromium and mobile WebKit. One initial WebKit run timed out opening the invitation. The keyboard test now waits for the modal to set focus before pressing Enter. All 12 passed on rerun.

A temporary local fixture paired Wedding Details with the embedded template in Chromium and WebKit using Los Angeles and Kiritimati timezones. Verified 26th/27th, same-day entries with one marker, end-of-year rollover, leap day, Google Calendar date ranges, clearing, a wedding moved past the reception and the field hidden on Royal. Inspected mobile captures including September at 320 px and moved the calendar icons away from the floating music control. Removed the fixture before building. Save and publication used mocked RPC responses. No live database, physical phone or deployment checks.

### Ruby calendar spotlight and bell

TypeScript, ESLint, production build, 28 contracts and six local mobile Chromium/WebKit browser checks passed. Verified the Web Audio oscillators start on a running context at reveal, stay silent on small scroll reversals and paused music, and rearm after music resumes and the calendar rewinds. Checked shadow fade, reduced-motion layout, and calendar actions. Inspected 390 × 844 captures during and after the reveal. Fixed a WebKit issue with the flipped sheet covering the heading. A temporary 26th/27th fixture was removed before building. An offline render of the isolated bell peaked at 0.104 and finished in silence. No physical-device listening or deployment check.

### Ruby Royale separate reception venue

TypeScript, ESLint, production build, 30 contracts and four local mobile Chromium/WebKit preview cases passed. A temporary local editor fixture on both engines verified the shared default, separate fields, pin changes, out-of-order short-link responses, a stale lookup superseded by a new pin, address fallback, same-day and cross-month events, clearing the date and switching back to one map. Compared the iframe, directions and Google Calendar destinations. The fixture simulated Google map frames and the short-link endpoint and was removed before building.

Nine checks passed in disposable in-memory PGlite using the repository's readiness helpers, prior Ruby validator and new migration. Covered shared and separate locations, invalid coordinates, unsafe URLs, earlier reception dates and a non-Ruby event requirement. Extended the authenticated provider test but did not run it on a hosted target. No hosted migration, real-device Google app or deployment verification.
