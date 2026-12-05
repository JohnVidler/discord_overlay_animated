# Discord Overlay Animated

An animated Discord voice overlay for OBS. See [PLAN.md](PLAN.md) for progress.

## Setup

1. `npm install && npx playwright install chromium`
2. `cp .env.example .env` and set `STREAMKIT_URL`
3. Start the Discord desktop app
4. `npm run reader` (set `HEADLESS=1` in `.env` to hide the browser)
5. `npm run dev`, then add http://localhost:5173 as an OBS browser source

## URL options

| Option | Effect |
|---|---|
| `layout=list` (default) | Discord-style list down the left edge |
| `layout=circle` | Users in a circle around the centre |
| `layout=row` | Users along the bottom edge |
| `size=120` | Sprite size in pixels (default: 80 for list, otherwise 160) |
| `demo` | Fake users, no Discord needed |
| `debug` | Status page with user IDs and the reader log |

To add a layout, see [src/overlay/layouts.ts](src/overlay/layouts.ts).

## Sprites

Put images in `public/sprites/` and edit `public/sprites/config.json`. Each
state (`idle`, `speaking`, `muted` and `deafened`) is a list of frames and an
`fps`, and loops. Without its own frames, `muted` shows `idle`, and `deafened`
shows `muted` or `idle`. There
is no limit on the number of frames, but each one must be listed. Join and leave
are animated by the overlay itself (see `presence` in
[Overlay.tsx](src/overlay/Overlay.tsx)).

The first time the reader sees a user, it makes `public/sprites/<user id>/` from
their Discord avatar. It never writes to a folder that already exists, so you can
replace the images there or edit its `sprites.json` (the list of frames). Delete
the folder to generate it again, for example after an avatar change.

User folders are ignored by git. The `default` set is used if a user has no
sprites, and by the demo.

Entries under `users` in `config.json`, keyed by Discord user ID, override a
user's folder. Any state you leave out comes from the folder.

```json
"users": {
  "123456789012345678": {
    "idle": { "fps": 2, "frames": ["john/idle-0.png", "john/idle-1.png"] }
  }
}
```
