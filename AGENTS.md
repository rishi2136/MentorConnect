# MentorConnect Agent Instructions

## Project

MentorConnect is a two-application TypeScript project: `client/` is a React 19/Vite UI and `server/` is an Express 5/Mongoose API with Passport, Mongo-backed sessions, Socket.IO chat/signaling, and WebRTC call support.

## Working rules

- Preserve the client/server boundary, server-side authorization, UTC session instants, and mentor-timezone availability rules.
- Keep credentials and secrets in ignored environment files or deployment secret stores. Never print, paste, commit, or document secret values; `server/.env.example` is the safe reference for variable names.
- Treat client guards and hidden controls as UX only. Enforce authorization in the server middleware/controllers/services.
- Use the application-local commands from `client/` or `server/`; there is no root `package.json`.
- Before changes, inspect `git status`. Do not reset, revert, delete, commit, push, deploy, run migrations, or connect to production without explicit approval.
- Do not modify schemas, dependencies, environment configuration, or unrelated files as part of a feature task.

## Validation

Run the narrowest relevant checks. Current baseline checks are `server`: `npm test`, `npx tsc --noEmit`; and `client`: `npm run lint`, `npx tsc -p tsconfig.app.json --noEmit`. Do not claim a build, integration test, production operation, or manual browser check unless it was actually performed.

## Documentation and handoff

Keep `PROJECT.md`, `TASKS.md`, and `STATE.md` concise and source-referential. Update only the relevant document after meaningful work. Record uncertainty explicitly, keep task statuses to `BACKLOG`, `READY`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, or `DONE`, and report changed files, checks, failures, remaining risks, and approval questions at completion.
