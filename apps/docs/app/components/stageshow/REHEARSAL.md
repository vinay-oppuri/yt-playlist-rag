# Rehearsal: apps/docs Stageshow Revamp

- **HeroStudioDemo**: Gold `hero-demo` + `ai-chat` (corner-bled `636x380` browser window, `compact` `358x320` at `<500px`, light lecture player surface, streamed answer, clicked `22:15` citation scrubbing playhead to `22:10` `-5s` lead-in, caused `New thread` reset).
- **WorkspaceTourDemos**: 4 `play="once"` `560x320` (`compact` `358x320`) Stageshow scenes for `Study Studio`, `Playlist Library`, `Topic Search`, and `Saved Threads`.
- **CapabilitiesBento**: Gold `bento` (`Hero and strip` 5-tile grid: 2x1 `Evidence check` Window, 1x1 dark `-5 sec` stat tile, 1x1 Hinglish `Field` component, 1x1 background queue `Card`, 1x1 `Connector` hybrid retrieval diagram).
- **ArchitectureFlowDemo**: `740x212` (`compact` `358x324`) `Connector` diagram for `/docs` showing `Next.js + Better Auth` -> `FastAPI + PyJWT` -> `Neon Postgres` + `Qdrant v1.20`.

## Beats (HeroStudioDemo)
1. `type`: Types `"How does tabulation save space?"` into composer `Field` -> `send` (`Enter`)
2. `stream` + `cites`: `"Searching playlist transcripts"` -> `Stream` answer + `22:15` citation button
3. `click-cite`: Cursor clicks `22:15` -> playhead scrubs `42% -> 68%`, time rolls `18:37 -> 22:10`, `-5s lead` & caption crossfade via `States`
4. `reset`: Cursor clicks `New thread` (wide) -> resets cleanly to opening frame

## Captured
- Widths: `1280px` wide (`/` and `/docs`), `390px` compact (`/` and `/docs`)
- Shots: `--still --gate`, `--reduced --still --gate` (poster), `--states --gate` (wide & `390px`), `layout.mjs` (`1280px` & `390px`)
- Visual verification: `hero-still-2.png`, `hero-poster-3.png`, `hero-states-final2.png`, `hero-states-390-final2.png`, `bento-poster-3.png`, `tour-still-final3.png`, `arch-still-3.png`, `host-home-1280-2.png`, `host-home-390.png`, `host-docs-390.png`

## Film & Layout Notes
- `layout.mjs` on `/` (`1280px` and `390px`) and `/docs` (`390px`): `layout: no-issues-detected`.
- `film.mjs` under Next.js Turbopack bundles `app/kit/phone.css` into `/_next/static/chunks/*.css`, so `detectKitOverride` emits 6 false-positive `kit override: .ss-phone*` lines (no `Phone` component is rendered and no kit part geometry is overridden in app CSS).
- All framing, cut-by-crop, dark-slab, half-pixel-glyph, and vanish-without-exit findings were resolved and re-filmed.
- Not checked: interactive clicking of the other 3 tabs (`dashboard`, `explorer`, `threads`) in headless film (their JSX uses the same `Window` bleed geometry verified on `studio`), and `--dark` theme (page ships light editorial theme).
