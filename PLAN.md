# Plan

An animated Discord voice overlay for OBS.

## Architecture

StreamKit (headless Chromium) -> `server/reader.ts` -> local WebSocket -> React overlay

The reader takes voice events from the Discord RPC messages StreamKit receives,
not from the page markup. It sends the full user list on every change, and the
overlay works out join and leave from the differences.

## Core

- [x] Authorise StreamKit from an automated browser, visible and headless
- [x] Reconnect the web page when the reader restarts
- [x] Voice state from RPC messages (join, leave, speaking, idle)
- [x] Recover when Discord restarts
- [x] Sprite config: individual frame images per state, per user, with a default
- [x] Transparent overlay with idle and speaking sprite animations
- [x] Smooth join and leave animations using Motion
- [x] Generate sprites from each user's avatar, with a flapping top two thirds
- [x] Never overwrite an existing user folder
- [x] Muted and deafened states with their own sprites

## Layouts

Chosen with `?layout=<name>`.

- [x] `list`: Discord-style list (default)
- [x] `circle`: users spaced around the centre of the viewport
- [x] `row`: users along the bottom edge
- [ ] More layouts (to be decided)

## Needs live testing

- [ ] Mute and deafen, by the user and by the server
- [ ] Avatar sprites for real users, from a fresh user folder
- [ ] Speaking and idle through to the overlay with real Discord events
- [ ] Join and leave with a second user
- [ ] Discord restart while the reader is running
- [ ] OBS browser source: transparency and sizing

## Later ideas (not agreed)

- Serve the built overlay from the reader, so OBS needs one process
- Hot reload of sprite config
