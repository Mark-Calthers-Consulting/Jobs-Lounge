# Jobs Lounge frontend

Next.js application for public vacancies, candidate accounts, applications, and the administration centre. Production browser requests use the separately deployed Express API directly; the same-origin `/api/backend/*` gateway remains available as a local-development fallback.

## Requirements

- Node.js 22 LTS (22.13 or later) or Node.js 24+; cPanel uses Node.js 22
- npm
- A running Jobs Lounge backend

## Local setup

```sh
npm ci
cp .env.example .env.development
npm run dev
```

Set `API_ORIGIN=http://localhost:5000` in `.env.development`, then open `http://localhost:3000`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `API_ORIGIN` | Yes | Server-only backend origin without `/api`. Used by rewrites and Server Components. |
| `NEXT_PUBLIC_API_ORIGIN` | Yes in production | Public Express API origin without `/api`. Used by browser requests. |
| `NEXT_PUBLIC_ORIGIN` | Yes in production | Canonical frontend origin used for share links. |
| `NEXT_PUBLIC_GA_ID` | No | Google Analytics measurement ID. |

Never replace `API_ORIGIN` with a `NEXT_PUBLIC_*` variable; backend topology and credentials must remain server-side.

## Commands

```sh
npm run dev      # local development server
npm run lint     # ESLint and accessibility rules
npm run test:unit # Vitest component and utility tests
npm run build    # production compile, type-check, and route generation
npm run build:cpanel # build and prepare the upload-ready cPanel bundle
npm run start    # run the compiled Next.js server
```

Treat unit tests, lint, and build as required pre-deployment checks.

## Route groups

- `/`, `/vacancies`, `/vacancies/[jobId]`, `/blog`, `/contact`: public pages
- `/auth`: candidate authentication
- `/dashboard/*`: authenticated candidate area
- `/admin-center/login`: administrator authentication
- `/accept-staff-invitation`: secure staff password creation
- `/admin-center/*`: role-protected staff area for Administrators, Recruiters, and Super administrators
- `/admin-center/blog/*`: Recruiter/Super-admin article management and Markdown editing
- `/admin-center/emails`: Super-admin-only team email composition and 30-day delivery history
- `/api/backend/*`: same-origin proxy to the Express `/api/*` routes

Route protection is enforced in the dashboard/admin layouts and again by the backend authorization middleware. Frontend checks improve navigation but are not a security boundary.

## Architecture

- Next.js App Router provides server-rendered public pages and client-side dashboard workflows.
- TanStack Query owns remote server state and invalidation.
- React Hook Form/Zod provide form handling and shared client validation where applicable.
- Authentication uses the backend’s secure, HTTP-only cookie. Unsafe browser requests obtain and send a signed CSRF token through `csrfFetch`.
- Browser requests use `NEXT_PUBLIC_API_ORIGIN`; the `/api/backend/*` route is a same-origin fallback for compatible environments. `next.config.ts` defines security headers, CSP, and private-page cache controls.
- Public Career Insights uses managed Cloudinary cover images with local category artwork as its legacy fallback.

Backend architecture, API contracts, deployment steps, and incident procedures live in the backend repository documentation.

Deferred frontend product and design work is tracked in [BACKLOG.md](./BACKLOG.md).

The [full Jobs Lounge feature catalogue](../backend/docs/features.md) in the surrounding workspace records implemented public, candidate, staff, Super-admin and infrastructure capabilities. The backlog also tracks the seven planned multi-company platform workstreams, including the decision not to offer external employers mail-sending tools.

## Production deployment

The frontend is deployed as its own cPanel Application Manager app. It is not part of the Express backend app.

1. Set `API_ORIGIN` to the cPanel API origin, for example `https://jobsapi.example.com`.
2. Set `NEXT_PUBLIC_ORIGIN` to the public frontend origin.
3. Run `npm ci`, `npm run lint`, and `npm run build:cpanel`.
4. Upload the contents of `cpanel-deploy` to the frontend application directory.
5. Register `app.js` as the application startup file and use Production mode.
6. Confirm `/api/backend/health/ready` returns HTTP 200 through the frontend origin.

See [the cPanel deployment guide](./docs/cpanel-deployment.md) for the complete setup and cutover checklist.

Do not point production at Render or another legacy API origin.

## Dependency security

Commit `package.json` and `package-lock.json` together. After updating them, run
`npm ci`, `npm audit`, `npm audit --omit=dev`, `npm run test:unit` and
`npm run build:cpanel`. Keep `next`, `@next/third-parties` and `eslint-config-next`
on matching releases. The frontend deployment uploads the built standalone
runtime, including its dependencies; rebuild the bundle before deploying fixes.
Vite is explicitly kept on its patched 7.x line for Vitest 4 compatibility.

The scoped `@tailwindcss/typography > postcss-selector-parser` override uses
patched 6.1.5 for GHSA-rj75-hqrm-r3gf because typography pins affected 6.0.10.
It retains the parser's existing major version. Remove the override when the
plugin updates its dependency. Avoid `npm audit fix --force`, which can
downgrade the typography plugin instead of fixing its pinned parser.
