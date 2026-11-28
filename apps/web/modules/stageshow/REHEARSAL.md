# Rehearsal: apps/web Stageshow Revamp

- **AuthStudioShowcase**: `560x440` Study Studio preview on `/login` and `/signup` (`play="loop"`, light + dark themes synced via `ThemeToggle` / `html.dark` and `Stage` `data-theme`), showing live lecture playback, transcript-grounded answer streaming, clickable `12:47` citation jumping the playhead to `12:42` (`-5s lead`), and `New thread` reset.
- **EmptyLibraryStage**: `680x186` (`compact` `358x296` below `640px`) 3-step `Connector` diagram for empty Dashboard library state (`Paste URL` -> `Chunk` -> `Cited Q&A`).
- **EmptyStudioStage**: `540x292` (`compact` `358x240` below `540px`) Study Studio empty-player preview highlighting `-5s` lead-in, transcript evidence cutoff, and click-to-jump timestamps.

## Beats (AuthStudioShowcase)
1. `type`: Cursor moves to composer `Field` and types `"Where does FastAPI validate request bodies?"`
2. `send`: User bubble opens and `"Checking transcript chunks"` indicator appears
3. `stream`: `Stream` reveals transcript-grounded answer + `[▶ 12:47]` citation button
4. `cite`: Cursor clicks `[▶ 12:47]` -> playhead scrubs `28% -> 64%`, time rolls `05:18 -> 12:42`, `-5s lead` & caption crossfade via `States`
5. `reset`: Cursor clicks `New thread` -> resets cleanly to opening frame

## Captured
- Route: `/login` (`1280px` wide & `390px` compact)
- Shots: `--reduced --still --gate` (light & `--dark`), `--states --gate`, `layout.mjs` (`1280px` & `390px`)
- Screenshots verified: `web-auth-poster-3.png`, `web-auth-dark-3.png`, `web-auth-states-3.png`, `web-login-1280-3.png`, `web-login-390-3.png`

## Film & Layout Notes
- `layout.mjs` on `/login` (`1280px` and `390px`): `layout: no-issues-detected`.
- `film.mjs` under Next.js webpack bundles `app/kit/phone.css` into `/_next/static/chunks/*.css`, so `detectKitOverride` emits 6 false-positive `kit override: .ss-phone*` lines (no `Phone` component is rendered in `apps/web`).
- Dark mode & cursor initial placement: `Stage.tsx` syncs `data-theme` after SSR hydration and places the initial cursor before first intersection so `--dark` and `layout.mjs` match initial frame expectations.
- Not checked in headless browser film: authenticated routes (`/` workspace with `DashboardView`, `StudioView`, `SearchExplorerView`, `SystemHealthView`), which require a signed-in Better Auth session; these were verified statically via TypeScript, ESLint, and production Next.js build.
