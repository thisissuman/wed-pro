# Project operating instructions

Read this file and [canonical project context](.cursor/rules/project-context.mdc) before repository edits. Preserve unrelated work, saved invitations and all existing template designs. Keep repeated workflows and changed contracts in this file or linked durable docs; explain unfamiliar commands in plain language. Never expose secrets, rewrite applied migrations, or push directly to main.

## Current workflow: normal checks after changes

Task 16 assessment and the authorized production release are complete with explicit coverage limits. Run appropriate checks after every change and record material results in [verification evidence](docs/task-16-verification.md). The tasks 01–15 no-testing phase is historical. User acceptance of the Preview does not establish independently measured real-device/Auth/WhatsApp coverage; outstanding cases remain in the linked runbooks.

Use only explicitly identified disposable database/media setups. On 4 October 2026 the user authorized migrations and disposable verification on the shared Supabase/Cloudinary targets. Five migrations are now applied, including two verification fixes; repository filenames match MCP-assigned history versions without changing applied SQL. Original 5 invitations/3 published copies and their content/link digest are preserved. Cloudinary credentials, signed presets and generated PNG/WAV signing/upload/completion pass; generated fixtures were removed. Two-owner database coverage passes; 40 distinct authenticated Chrome/WebKit browser cases pass; PR #20 is merged and the matching Production app is live. See current evidence for exact coverage and remaining cases. Never infer authorization from credentials or estimated row counts. The user authorized commit/push on the existing codex branch and Vercel Preview configuration/deployment for device testing. On 4 October the user accepted the Preview and authorized Production configuration, merging PR #20 and production deployment. Leave the current Cloudinary secret unchanged at the user’s explicit request; its rotation risk remains documented. Password changes, messages and deletion of personal invitations/media remain unauthorized. Do not force dependency upgrades or disable gates. Restore the normal workflow only after the final stage is actually complete.

## Contracts to preserve

- Free Beta: Royal Rajputana (`royal`), Floral Elegance (`floral-elegance`), Royal 3D Wedding Cinema (`royal-3d-cinema`), Ruby Royale (`ruby-royale`, [two migrations required before release](supabase-db.md#ruby-royale-rollout)); three total invitations per owner, including published ones. Ruby Royale omits events and RSVP in the editor, guest view and publish checks. The other designs use WhatsApp/external RSVP, without payments, guest storage or analytics. No fabricated testimonials or unsupported product claims.
- Owner working JSONB is private in `invitations`; guests and metadata read only `published_invitations`. Save/publish/unpublish use the revision queue and trusted RPCs. Stale application revisions return PT409/HTTP 409, never SQLSTATE 40001 (which causes PostgREST retry loops). Preserve first-publication slugs/suffixes; no direct INSERT/UPDATE or public working-table fallback.
- Protect internal navigation and save errors with save/discard/cancel and owner/invitation-scoped recovery. Keep temporary preview/crop state out of saved content. Readiness validation belongs in both the shared helper and database publish transaction; draft saving remains permissive.
- Creation uses the owner-profile-serialized quota RPC. Radix ModalSurface/shared Dialog supplies focus/background/scroll behavior; template overlays remain inline. Keep framer-motion and radix-ui.
- Upload app endpoints accept bounded JSON; bytes go directly to Cloudinary with authenticated signing and metadata completion. Keep secrets server-only; do not restore unsigned ownership assumptions.
- Registry metadata imports no template runtimes. Use SSR-enabled lazy loaders, centralized legacy IDs, shared preview IDs and share-image resolver. Isolate studio/template/on-image colors, retain 44px targets and reduced-motion/skip/reveal/tap-first music behavior. Demo dates are computed from a supplied server/creation reference, never advanced for saved invitations.
- Static session exemptions use explicit namespaces/exact paths, not extensions/substrings. Preserve protected route boundaries/cache/range behavior. Keep immutable v1 and uncertain legacy media until historical evidence permits retirement.

## Detailed references

| Topic | Documentation |
| --- | --- |
| Ordered tasks/status | [Roadmap](docs/next-steps-prompts.md) |
| Pending cases and rollout order | [Verification plan](docs/pending-verification.md) |
| Environment/CI prerequisites and commands | [Environment and CI](docs/environment-and-ci.md) |
| Schema/access/ordered migrations | [Database reference](supabase-db.md) |
| Publication, queue, links | [Persistence contract](docs/invitation-persistence.md) |
| Navigation, recovery, validation | [Editor safety](docs/editor-safety.md) |
| Direct upload setup/limitations | [Cloudinary uploads](docs/cloudinary-uploads.md) |
| Trusted creation cap | [Quota contract](docs/invitation-quota.md) |
| Focus/overlays/selects | [Accessibility contract](docs/accessible-overlays.md) |
| Share images/lazy runtimes | [Sharing and loading](docs/sharing-and-template-loading.md) |
| Mobile/motion/themes/demos | [Polish contract](docs/mobile-motion-theme-and-demos.md) |
| Routing/factual marketing | [Routing and copy](docs/session-routing-and-product-copy.md) |
| Deletions/retained assets | [Cleanup decisions](docs/cleanup-decisions.md) |
| Final security/mobile cases | [Security](docs/hardening-security.md), [mobile QA](docs/qa-mobile.md) |
| Template development | [Architecture](.cursor/rules/template-architecture.mdc) |

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
