# Next.js frontend integration and deployment

## Architecture

The Next.js application under `frontend/` is the intended primary user interface. It uses same-origin browser requests to `/api/v1`; `frontend/next.config.ts` rewrites those requests to the FastAPI origin configured by `SUPPLYMIND_BACKEND_URL`. In Vercel, set that variable to:

`https://supplymind-ai-hackathon-26-27.onrender.com`

Do not expose provider credentials through `NEXT_PUBLIC_*` variables. Twilio, Resend, Exotel, Sarvam, n8n, Langfuse and model credentials remain on the backend service.

## Frontend capabilities

The Next.js application already provides the organization-scoped operational console, inventory, procurement, logistics, planning assistant, agent run history, analysis/action tools, approvals, audit and administration.

The Communications navigation group now adds an organization-scoped workspace for:
- Provider configuration readiness from `GET /organizations/{org_id}/intelligence/providers`. This is configuration readiness only, not a live provider-account health check.
- Consent-gated SMS and WhatsApp. The UI records recipient opt-in using `POST /communications/consent` and queues a message through `POST /communications/messages`. Backend authorization, E.164 validation, tenant consent, STOP suppression, idempotency and durable outbox rules remain authoritative.
- Operational email queueing through `POST /communications/emails`. Backend authorization, recipient suppression, idempotency and outbox delivery remain authoritative.
- Durable communication delivery history from `GET /communications/outbox`.
- Voice call audit history from `GET /intelligence/exotel/calls`. The overview intentionally does not place calls. Call initiation remains a separate admin-only action with explicit recipient consent, external-processing consent and hosted-AI consent where applicable.

The workspace is visible only to organization admins, managers and auditors. Write actions remain restricted by backend role checks to admins and managers.

## Deploying the frontend to Vercel

Create or link a Vercel project to this repository with:
- Git repository: `gurvekartik6/supplymind-ai-hackathon-26-27`
- Production branch: `main`
- Root directory: `frontend`
- Framework: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output: Next.js default

Required environment variable:
- `SUPPLYMIND_BACKEND_URL=https://supplymind-ai-hackathon-26-27.onrender.com`

The project must have access to the GitHub repository and Vercel project-creation permission. Keep the Render FastAPI service running as the backend. Do not switch DNS or retire the legacy Render-served UI until the Vercel deployment has passed sign-in, organization selection, agent workflow, communication queue, approval and responsive-browser acceptance checks.

## Current deployment limitation

The connected Vercel workspace returned HTTP 403 when asked to create the linked project, and the previously mentioned Vercel URL was not found in that workspace. No production domain or Render routing was changed by this implementation. A Vercel team/project owner with repository access must create or authorize the project before a Vercel deployment can be produced. The existing Render service continues serving its legacy static UI from `app/static`.

## Verification

The GitHub Actions frontend job builds and typechecks the Next.js app. The browser smoke suite is the next acceptance gate for the new Communications workspace. Provider delivery is not inferred from successful queueing; it must be tested separately against approved provider accounts.
