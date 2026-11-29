# MentorConnect Tasks

Statuses: `BACKLOG`, `READY`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, `DONE`. Items marked recommendation are AI-generated audit recommendations, not owner-approved requirements.

## Existing gaps and verified risks

- **MC-001 - READY - P1 - Recommendation:** Define and implement the production payment flow. Current payment-provider integration is not configured and financial screens are not established as API-backed. **Done when:** owner-approved provider/ledger/refund requirements exist, server endpoints and persistence are implemented, secrets remain server-side, and integration tests cover authorization and failure paths.
- **MC-002 - READY - P1 - Recommendation:** Separate admin chat read and send permissions. `server/src/socket.ts` currently uses the same `canJoinSession` authorization for admin chat access and message sending. **Done when:** the intended admin policy is approved, enforced separately, and tested.
- **MC-003 - READY - P1 - Recommendation:** Replace demonstration admin, services, and financial UI with verified API-backed flows or label/remove unsupported actions. **Done when:** every displayed action has an authorized server path and persistence, with acceptance tests.
- **MC-004 - BACKLOG - P1 - Recommendation:** Add API/integration tests using an isolated local MongoDB test setup. Existing automated tests cover utility/service logic only; no endpoint or database workflow suite was found. **Done when:** auth, profile, booking, authorization, chat, and session lifecycle paths run repeatably without production dependencies.
- **MC-005 - BACKLOG - P2 - Recommendation:** Add end-to-end browser coverage for onboarding, booking, chat, and two-participant calls, including timezone and permission cases. **Done when:** a documented local test fixture runs in CI or an approved test environment and reports failures clearly.
- **MC-006 - BACKLOG - P2 - Recommendation:** Establish deployment/operations requirements: HTTPS, MongoDB backups, session expiry/rotation, CORS origins, OAuth, Metered TURN, Cloudinary, optional semantic search, logging, monitoring, and incident handling. **Done when:** an owner-approved deployment checklist and non-production verification procedure exist.

## Milestones

1. **M1 - Product scope approval:** approve payment, admin, services, and deployment requirements; resolve outstanding questions.
2. **M2 - Production-safe backend:** harden authorization and implement the approved payment/admin/service APIs with integration tests.
3. **M3 - Client completion:** connect dashboard workflows and remove unsupported demonstration behavior.
4. **M4 - Release validation:** run browser, cross-network WebRTC, security, deployment, and backup/restore checks.

## Baseline acceptance

The current validation baseline is 17/17 server tests passing, client lint passing, server/client no-emission type checks passing, server/client production builds passing, and `git diff --check` passing. The working tree is not clean because feature and documentation changes remain uncommitted. No production database or external service was contacted.
