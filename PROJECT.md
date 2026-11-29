# MentorConnect Project

## Purpose and users

MentorConnect connects students with mentors for discovery, profiles, scheduled one-to-one video sessions, chat, and role-aware dashboards. Users are students, mentors, and administrators.

## Stack and architecture

- `client/`: React 19, TypeScript, Vite, React Router, Tailwind CSS, and Socket.IO client.
- `server/`: Node.js, TypeScript, Express 5, Mongoose/MongoDB, Passport, `express-session` with Mongo store, Socket.IO, Cloudinary profile-image storage, and optional local embedding/vector search.
- Browser HTTP requests use the session cookie and Vite proxies `/api` and `/socket.io` locally. Socket.IO handles authenticated chat and signaling; WebRTC carries media directly between browsers using STUN and optional server-issued TURN credentials.
- Entry points: `client/src/main.tsx`, `client/src/App.tsx`, `server/src/server.ts`, and `server/src/app.ts`.

## Implemented functionality

- Email/password signup, login, logout, current-user restoration, and optional Google OAuth.
- Student onboarding/profile CRUD and mentor onboarding/profile CRUD.
- Mentor availability, free-session settings, API-backed search, filtering, sorting, and refresh-safe public profile navigation.
- Session booking, mentor accept/reject, student cancellation/editing, completion, deletion of eligible sessions, UTC scheduling, and mentor-timezone availability validation.
- Session-scoped MongoDB chat with authenticated Socket.IO access and browser WebRTC call flow.
- Optional profile-picture upload, replacement, and removal for authenticated users through Cloudinary, with server-side file validation and stored public image metadata.
- Optional semantic mentor search using a local embedding model and the checked-in vector-index definition; standard text/filter search remains available.
- Client routes include home, mentor directory/profile, student/mentor/admin dashboards, onboarding, chat, and calls.

## Server/API and data

Routes are mounted in `server/src/app.ts`: `/api/users` (auth and profile pictures), `/api/students` (student profile), `/api/mentors` (search/profile), and `/api/audio-meet-sessions` (sessions and `/:sessionId/ice-servers`). Socket events and authorization live in `server/src/socket.ts`.

Mongoose models in `server/src/models/` cover users, students, mentors, sessions, chat messages, and payment methods. Sessions reference student/mentor profiles; chat messages reference sessions and senders. No migration framework or schema migration directory was found. `server/config/mentor-vector-index.json` defines the optional mentor vector index.

## Constraints, decisions, and unknowns

- Session records are UTC instants; weekly availability is interpreted in the mentor's configured IANA timezone. The legacy `audio-meet-sessions` route name remains for compatibility although new sessions are video-only.
- Secrets are server-side only. Production requires appropriate HTTPS, MongoDB, CORS, cookie, OAuth, Metered TURN, Cloudinary, and optional vector-search configuration.
- Admin management, mentor services, and financial/payment screens contain local or demonstration UI. No production payment-provider integration is configured.
- Automated coverage currently targets selected ICE, timezone, and mentor-session-count logic. Endpoint, browser, database, Cloudinary, semantic-search, and cross-network WebRTC coverage is not established.
- Server and client production builds currently pass, but runtime/external-service behavior was not verified in this workspace.
