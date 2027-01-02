# Frontend backlog

This file records intentionally deferred product and design work that should survive beyond the current development conversation.

## Archive job status

Status: deferred

- Revisit the job lifecycle to introduce or refine **Archive** as a job status.

## Job expiry notification system

Status: deferred

- Notify the relevant team members when an open vacancy is approaching its application deadline and when that deadline has passed.
- Define reminder windows, recipient ownership, delivery channels, deduplication, and the expected close, extend, or archive actions before implementation.
- Reuse the existing notification and durable email infrastructure where appropriate without requiring a notification to change the vacancy status automatically.

## Service monitoring and Super-admin operations

Status: deferred

- Configure an independent external uptime monitor for the public frontend, direct API liveness and readiness endpoints, the frontend-to-backend gateway, response latency, and TLS certificate expiry.
- Keep outage detection and alert delivery outside Jobs Lounge so monitoring remains available when the frontend, API, database, cPanel, or authentication flow is unavailable.
- Add a Super-admin-only **Operations** page for diagnosing reachable but degraded services rather than treating the page itself as the outage monitor.
- Add a curated authenticated operations API that reports safe summaries for API uptime and deployment version, MongoDB readiness, email-worker heartbeat, email outbox depth by state, recent delivery success/failure, recent backend error totals, response latency, and Cloudinary configuration/last successful upload.
- Do not expose the Prometheus `METRICS_TOKEN`, raw logs, recipient details, credentials, provider responses, or other secrets to the browser.
- Present clear **Operational**, **Degraded**, **Unavailable**, and **Unknown** states with last-checked timestamps, actionable explanations, accessible refresh behaviour, and explicit partial-failure handling.
- Add alerts for readiness failures, growing email retry queues, dead email records, stale worker heartbeats, elevated server-error rates, and certificate expiry; define alert channels, ownership, escalation, and acknowledgement expectations.
- Account for Passenger process suspension and multi-process metrics when designing heartbeats and interpreting process-local counters.

## Announcement read receipts

Status: deferred

- Add true per-recipient, per-announcement read receipts so Super-admins can see which active team members read an announcement and when.
- Keep popup dismissal separate from reading an announcement, and preserve the current lightweight unread timestamp until the receipt system replaces it safely.
- Define what action counts as read, recipient snapshots for staff who join or leave after publication, retention, pagination, privacy-safe auditing, and aggregate read-rate reporting before implementation.
- Avoid creating receipt records for every recipient at publish time where an on-demand or sparse model can provide the same result more cheaply.

## Candidate email campaigns

Status: manual candidate messages and newsletter delivery implemented; automatic campaigns deferred

- The **Emails** centre now supports filtered candidate messages and opt-in newsletters, drafts, server previews, test emails, immediate/scheduled dispatches, opt-outs, controlled delivery and retained reporting. Recruiters remain restricted to their own vacancy applicants.
- Implement actual job-alert delivery for candidates who enable `New vacancy alerts`; the current setting only persists their preference.
- Manual career newsletters honor `Career newsletter` and may include published articles and public opportunities. Optional active-team inclusion honors separate staff newsletter opt-outs.
- Keep recurring campaigns, automatic vacancy-alert delivery, automatic staff reminders and engagement tracking deferred.
- Before rollout, confirm actual SMTP quotas and DKIM coverage of unsubscribe headers, reconcile indexes and verify a small controlled audience. Delivery continues to reuse the durable outbox without a cron or external campaign service.

## Contact form delivery destination

Status: deferred

- Check the live `CONTACT_EMAIL_TO` setting and its `EMAIL_FROM` fallback to confirm the actual recipient of contact form submissions.
- Compare the configured recipient with the public support email and verify delivery with a controlled test message.

## Staff security centre

Status: partially implemented

- Add a server-side session registry with a device/session list and individual revocation.
- Add **Sign out all other sessions** with confirmation and security notification.
- Record successful and failed staff sign-ins with a defined retention policy and a privacy-safe activity view.
- Add TOTP multi-factor authentication, one-time recovery codes, MFA removal, and a secure recovery process.
- Require recent step-up authentication before sensitive actions such as staff role changes and organization configuration.
- Role-specific absolute staff session lifetimes are implemented for newly issued sessions, with controlled 8-hour, 24-hour, 3-day, 7-day, and 30-day options. All roles retain the existing 30-day default unless a Super-admin explicitly changes it.
- Add a Super-admin policy for mandatory staff MFA after TOTP support exists.
- Expand immutable security audit events and mandatory security notifications for account and policy changes.

## Career Insights future enhancements

Status: deferred

- Add related-article discovery after the public listing and category strategy have enough content to support it.

## Personalised vacancy recommendations

Status: category-based foundation implemented; richer criteria deferred

- Category interests, explainable matching, unapplied-vacancy exclusion, and recent-vacancy fallback are implemented.
- Let candidates additionally specify target roles, preferred locations, work arrangements, and job types.
- Extend deterministic recommendations to those explicit preferences and suitable non-sensitive profile fields.
- Reuse the same preference model for future job-alert targeting without using sensitive personal information or opaque automated scoring.

## Candidate acquisition attribution

Status: self-reported onboarding response implemented; aggregate reporting deferred

- The skippable questionnaire, controlled sources, conditional detail, versioned private storage, and Settings editor are implemented.
- Keep self-reported answers separate from any future automatically captured first-touch UTM/referrer attribution.
- Add privacy-safe aggregate reporting for Super-admins without exposing individual acquisition answers to routine recruiters or using them in hiring decisions.

## Candidate product onboarding

Status: coach marks deferred

- Add contextual coach marks only after the candidate dashboard, applications, profile, and vacancy interfaces are stable.
- Keep tours short, dismissible, keyboard accessible, and tied to genuine first-use tasks rather than replaying a generic product walkthrough.

## Weekly candidate application limit

Status: implemented

- Candidates can submit up to five applications per Monday-through-Sunday calendar week in the organization time zone, enforced by an atomic private account counter and the application write transaction.
- The application form shows the remaining allowance and reset date; the submission endpoint still rejects a stale or concurrent sixth attempt.
- New successful submissions consume a slot even if later withdrawn or deleted. Existing active applications in the current week count when a candidate's counter is first initialized.

## Consent-based talent pool

Status: deferred

- Allow registered jobseekers who have not applied for a vacancy to explicitly opt into recruiter discovery.
- Keep ordinary registered users outside the recruiter Candidates directory until they either submit an application or provide clear talent-pool consent.
- Capture the consent version and timestamp, provide an easy withdrawal control, and remove withdrawn profiles from recruiter discovery without deleting the candidate account.
- Define recruiter search, retention, access auditing, privacy notices, and any contact rules before enabling the talent pool.
- Keep talent-pool membership distinct from an application and never imply that a member applied for a particular vacancy.

## Google Analytics and Super-admin reporting

Status: deferred

- Add a production Google Analytics 4 property with separate development and production configuration so local and test traffic cannot pollute live reporting.
- Complete the Google-side reporting setup: confirm the production GA4 property and web data stream, create a dedicated Google Cloud project, enable the Google Analytics Data API, create a least-privilege service account, grant it read-only access to the GA4 property, and configure the property ID and service-account credentials only in the backend production environment.
- Load analytics only after the applicable consent decision, document the cookie/privacy behaviour, honour opt-out choices, and avoid collecting candidate contact details, document URLs, free-text application content, or other personally identifiable information.
- Track a bounded event taxonomy for vacancy discovery, filter usage, vacancy views, application starts and successful submissions, account creation, profile completion, saved vacancies, and Career Insights engagement.
- Exclude or clearly segment staff and automated traffic so admin activity does not distort candidate acquisition and conversion reporting.
- Preserve privacy-safe campaign attribution using UTM parameters and referrer categories, and align it with the planned self-reported **How did you hear about us?** data without attempting individual-level hiring analysis.
- Add a Super-admin-only **Analytics** page showing curated aggregate metrics such as users, sessions, acquisition sources, vacancy conversion funnels, top vacancies, application conversions, devices, locations at an appropriate aggregate level, and Career Insights performance.
- Retrieve reporting data through a backend-owned Google Analytics Data API integration; keep service-account credentials and provider responses off the frontend, apply bounded date ranges and dimensions, cache results, rate-limit requests, and return only the required aggregate contract.
- Provide comparison periods, explicit time-zone handling, last-updated timestamps, accessible charts/tables, loading and partial-failure states, and CSV export only if governed reporting requirements are later approved.
- Add CSP allowances, environment documentation, audit events for analytics access/configuration, secret-redaction tests, permission tests, event-contract tests, and production validation before enabling collection.

## Google candidate authentication

Status: deferred

- Add the official Google Identity Services **Continue with Google** button to candidate signup and login while retaining email/password authentication as a fallback.
- Verify Google ID tokens on the backend and store Google's stable subject identifier; do not store access or refresh tokens or request Gmail, Drive, or other unrelated scopes.
- Treat a Google email as verified only when the validated token includes the verified-email claim.
- Send new Google candidates through a short completion step for required information Google does not provide, particularly telephone, without creating placeholder profile data.
- Link existing candidate accounts only after verified-email and provider-identity checks, and prevent one Google identity from being linked to multiple accounts.
- Prevent candidate Google authentication from automatically linking, activating, or signing into staff accounts and pending staff invitations.
- Add unlinking and fallback-login safeguards so candidates cannot accidentally remove their only usable authentication method.
- Configure separate development and production web credentials/origins, update CSP for Google Identity Services, and add abuse-control, audit-redaction, accessibility, account-linking, and end-to-end authentication tests.
- Consider One Tap and Google Workspace-based staff SSO only after the standard candidate button flow is stable; staff accounts must remain Super-admin provisioned.

## Multi-company platform expansion

Status: company accounts, approvals, isolated vacancy/review workspaces and gated live recruitment implemented in source; production enablement, invitations and commercial workspaces remain separate

Recorded: 17 December 2026 (Africa/Lagos).

The `/employers` landing page now links to company registration and sign-in.
The free pilot foundation provides verified employer-only accounts or reused candidate identities,
immutable company access requests, manual MCC approval, organization/owner records,
a read-only company home, and MCC Organization Manager administration.
Public registration defaults off until backend/worker deployment, index reconciliation,
explicit-owner MCC bootstrap and rollout smoke tests are complete. See the
[organization rollout guide](../backend/docs/organizations.md).

Implemented foundation checklist (28 December 2026):

- [x] Company login, account creation, verification/recovery context and preserved candidate access.
- [x] Separate employer identities excluded from candidate metrics, directories, onboarding, applications and mail audiences.
- [x] Required CAC details, representative confirmation, normalized uniqueness, request withdrawal, rejected revisions and retained history.
- [x] Organization/owner membership records and multi-company selection, without recruitment ownership migration.
- [x] Super-admin-provisioned Organization Manager role, Organizations requests/companies directories, private notes and reasoned access decisions.
- [x] Additional organization-management capability for selected MCC Admins/Recruiters, controlled only by Super-admin Team actions. Preserve primary roles/dashboards; retain standalone Organization Managers. Revisioned grants/revocations invalidate sessions and are audited transactionally. Request notifications and read-only recruitment/CV oversight recheck effective access.
- [x] Revision/idempotency checks, transactional approval, shared-account deletion guards, private audits, persistent rate limits and deduplicated transactional notifications.
- [x] Disabled-by-default enrollment switch and dry-run-first protected MCC bootstrap tooling.
- [ ] Production rollout: deploy backend and restart every worker, reconcile indexes, select the existing Super-admin owner and dry-run/apply MCC bootstrap, deploy frontend, assign managers, smoke-test and enable requests.
- [x] Company draft workspace implemented in source: organization-scoped authoring, preview, List/Grid, archive/restore, immutable vacancy ownership and read-only MCC vacancy oversight. Separate rollout switch defaults off.
- [x] Dry-run-first MCC vacancy-ownership migration and ownership readiness checks implemented. Operator output on 30 December 2026 confirmed 95 production vacancies assigned to MCC and ownership verified; this does not establish subsequent deployment or company-access enablement. See [company jobs rollout](../backend/docs/company-jobs.md).
- [x] Settings cleanup implemented in source: keep MCC controls under Organization, put external registration/workspace availability in a separate External organizations tab, and make ownership enforcement permanent with no user-configurable disable switch.
- [x] Company publishing/applicant review and application-scoped read-only MCC oversight implemented in source; see Batch 3 rollout below. Invitations, commercial entitlements and broader delegated recruitment remain separate backlog work.

Current source release: gated live company recruitment (publishing and applicant review together).

- [x] Batch 1 implemented in source: shared recruitment capabilities/transactional owner guards, MCC-only application queries and nested reporting/audience joins, candidate-wide account operations, reused synchronized candidate snapshots and internal company applicant/CV/review services. No new company review endpoints or publishing enablement. MCC recruitment reporting remains MCC-only even for Super-admins; platform registration/profile snapshots remain separate.
- [ ] Batch 1 production rollout: deploy backend and restart all API/outbox workers, then smoke-test MCC reviews/Hired, personal history, application exports and staff email audiences. No new indexes, ownership remigration, historical snapshot backfill or frontend build required for the backend foundation.
- [x] Batch 2 implemented in source: owner-scoped applicant routes/screens, search/filter/stage totals/cursor pagination, review stages/Hired/priority, private notes/activity, authenticated submitted CVs, atomic bulk review and conflict handling. Existing private vacancy create/edit/preview/archive/restore controls link to scoped applicants. No employer emails, global candidate-profile access, company exports/analytics or publishing enablement.
- [ ] Batch 2 rollout: backend and worker restart before frontend; smoke-test two approved companies, multi-company ownership, suspension/revocation, saved CVs and unchanged MCC/candidate workflows. Empty company applicant queues are expected until publishing/intake ships; do not seed production applications to simulate use.
- [x] Batch 3 implemented in source: direct publish/close/reopen, all-status List/Grid/overview, public discovery/intake, atomic allowance/activity/receipt admission and read-only MCC applicant oversight. Public company recruitment defaults off under External organizations and requires workspace availability; pause/suspension preserves statuses/history.
- [ ] Batch 3 rollout: deploy backend/restart workers, reconcile `organization_jobs_lifecycle_recency`, deploy frontend, validate synthetic applications in staging and smoke-test pilot companies before manually enabling public recruitment. No ownership remigration or snapshot backfill. Keep public pause for rollback. See [release checklist](../backend/docs/company-jobs.md#batch-3-release-checklist).

Optional suggestion — not scheduled or required for company rollout: consider frozen submission-time
candidate profile snapshots if historical review/audit needs justify the extra stored data. The current
decision is to reuse the synchronized `candidateSnapshot`, not add a second `submissionSnapshot`.
Saved application CV references and academic assessments already retain their historical evidence
and are not part of this deferred suggestion.

- [x] Let approved, active company owners publish directly, close/reopen vacancies and manage their lifecycle within their own organization. No separate MCC approval per vacancy.
- [x] Include eligible company vacancies in public discovery and candidate applications with organization-aware status, grouping, suspension and application-intake checks. Preserve existing MCC client names and workflows.
- [x] Add owner-scoped applicant lists, application detail and existing review stages, including Hired and actual hire dates. Access follows the vacancy's organization, not a client-supplied ID or company name.
- [x] Define and enforce application-context access to synchronized candidate details and submitted CVs. Do not expose unrelated applications, the global candidate directory or general current-profile/CV browsing.
- [x] Extend read-only company recruitment oversight to Super-admins, Organization Managers and explicitly selected MCC Admins/Recruiters without giving unselected staff external access or granting external recruitment editing.
- [ ] Review every application/document, notification, worker, public lookup and cache path before release. Preserve platform account/application transactional emails; do not add employer email composers, MCC template access or bulk candidate messaging.
- [ ] Test two companies plus MCC, direct API bypasses, suspension and permission races, candidate access, historical submissions and unchanged MCC recruitment. Payments, invitations and external analytics/exports remain separate releases.

The workspace availability switch remains a genuine pause/resume control. It does not choose
between draft-only and live recruitment. Live recruitment is now implemented behind an independent public-recruitment switch, initially off;
settings cleanup alone does not enable it.

Evolve the current MCC-operated product into a platform with independent company workspaces. Keep the implemented product inventory in the [Jobs Lounge feature catalogue](../backend/docs/features.md); this section tracks the seven expansion workstreams, not shipped capabilities.

Confirmed scope: external employers will **not** receive a candidate, team, newsletter or application-message email composer/sending interface. MCC's existing communication tools remain internal. Platform-owned signup/account transactional emails remain separate from employer permissions. Do not carry the existing per-person MCC email grants into external employer memberships.

Confirmed platform oversight direction (28 December 2026):

- Authorized MCC platform staff must be able to see all organizations and their business/recruitment records. This is explicit platform access, not permission for every MCC staff member or any external company owner.
- **Organization Manager** is implemented as a separate MCC staff role for company access administration, alongside the Super-admin. It is separate from company membership roles and does not inherit MCC recruiter or email permissions.
- Additional organization management is also implemented as a Super-admin-assigned capability for individual MCC Admins and Recruiters, preserving their primary roles and dashboards. The grant never permits external recruitment editing or adds email/billing/global-settings access.
- Platform oversight is distinct from conducting recruitment on a company's behalf. Do not infer permission to change application stages, add recruitment notes or make hiring decisions from cross-company visibility; delegated recruitment remains undecided.
- Company access administration is implemented. Document access, recruitment viewing, exports and billing support still require explicitly scoped future interfaces; this foundation grants none of them. Visibility never includes plaintext passwords, authentication secrets or payment credentials.

### 1. Separate platform administration from company workspaces

- [ ] Define three access areas: Jobs Lounge platform administration, company recruitment workspaces, and the shared candidate dashboard.
- [x] Introduce organization identity/status and owner records, plus protected MCC bootstrap tooling. Per-company branding/settings and recruitment ownership migration remain open.
- [ ] Separate the workspace managing a vacancy from the advertised hiring company/client. Do not use `company.name` or uploader identity as the tenant boundary.
- [ ] Classify existing records as platform-owned, organization-owned or candidate-owned before adding ownership fields. Cover vacancies, applications, review notes/activity, documents, exports/approvals, notifications, settings, audit records and queued work.
- [ ] Design an explicit dry-run-first MCC ownership migration with backups, reconciliation, rollback/recovery and a compatible backend-first rollout. Do not assign unknown ownership silently at request time.
- [ ] Keep platform-wide reporting, editorial administration and operational controls distinct from company-owner powers.

Acceptance: MCC can operate through the new organization foundation, public listings still aggregate correctly, and a second test organization cannot access MCC's private recruitment records.

### 2. Replace global employer roles with organization memberships

- [ ] Add memberships with organization, user, role/capabilities, invitation/access state and revision metadata. Permit one person to belong to multiple workspaces with different permissions.
- [ ] Define the initial company role/capability matrix, including ownership, job management, application review, CV access, exports, team management and billing; avoid automatically copying all current global Recruiter/Super-admin powers.
- [x] Implement the Organization Manager platform role with company-request/profile visibility and explicit access-administration capabilities under Super-admin assignment. Cross-company recruitment viewing is not released.
- [ ] Establish server-verified workspace context from an active membership. Treat request-provided organization IDs as selectors, not authority, and reject missing/invalid context on private company paths.
- [ ] Scope reads, writes, searches, counts, filter options, joins, bulk actions, exports, files, notifications, cache/query keys and background jobs to their authorized organization.
- [ ] Recheck time-sensitive access for delayed jobs, membership removal and company suspension; cancellation/regranting must not revive unauthorized work.
- [ ] Provide safe workspace switching, invitations, role changes, access revocation and ownership transfer with protection against leaving a company without an owner.
- [ ] Make platform support/cross-company access explicit, least-privileged and audited rather than an accidental company-admin bypass. Identify the organization being viewed, audit sensitive reads/downloads/exports and administrative changes, and do not add implicit company-user impersonation.
- [ ] Add negative cross-company tests for guessed IDs, forged workspace selectors, reused connections/caches and every sensitive read/write path.

Acceptance: company ownership, active membership and the required capability are enforced on the server; a company owner is never a Jobs Lounge platform Super-admin.

### 3. Define candidate privacy and employer access boundaries

- [ ] Start with applicants-only employer access: an organization can review applications to its own vacancies, not search every Jobs Lounge signup or another employer's applicants.
- [ ] Keep a shared candidate identity/profile while treating each employer's application, review stage, notes and decisions as private organization-scoped records.
- [ ] Authorize submitted-CV access through the relevant application relationship. Do not grant unrestricted access to current profile CVs or other companies' submitted documents by knowing a candidate ID.
- [ ] Decide which profile fields may remain synchronized into an employer's application view and which documents/assessments remain frozen, preserving the current submitted-versus-current distinction.
- [ ] Define retention, candidate-account deletion, application withdrawal, employer offboarding and document-access consequences before external rollout; review the related notices/customer terms.
- [ ] Keep any future consent-based searchable talent pool a separately approved product with explicit discovery/contact consent, withdrawal and access auditing.
- [ ] Test the same candidate applying to two employers, including document replacement/removal and staff membership changes, to prove that neither employer can see the other's history.

Acceptance: applying to one company never grants another company access to the candidate's private applications, notes or documents.

### 4. Reuse the recruitment dashboard for employer workspaces

- [ ] Reuse maintained dashboard components and workflows rather than forking an independently evolving UI for each company; preserve the current quality/responsiveness/accessibility bar.
- [ ] Scope vacancy authoring/lifecycle, applicant search/filters, review stages/notes, submitted documents, team controls, recruitment analytics and exports to the active organization.
- [ ] Define external-employer export permissions/approvals separately from MCC's current global approval model. Company reports must not expose platform-wide candidate/registration figures.
- [ ] Add workspace branding and appropriate account/settings/billing navigation without exposing platform editorial, team-wide or global operations controls.
- [ ] Exclude all employer mail composition/sending tools and routes. Verify both hidden navigation and direct API denial; do not grant external access through the existing MCC delegated-mail settings.
- [ ] Classify platform-owned automatic signup/account messages separately; explicitly decide how existing automatic application receipts/deadline reminders apply outside MCC before reusing those workers.
- [ ] Decide how featured placement remains platform-controlled and whether any plan includes an allowance. Keep global promotional inventory separate from organization quotas; do not grant featuring merely because a future flag exists.
- [ ] Scope public vacancy grouping/deduplication by organization so similar openings from different employers cannot merge into one grouped card.

Acceptance: approved employers receive a polished, useful hiring workspace while remaining isolated from MCC/global powers and mail-sending tools.

### 5. Add subscriptions, entitlements and usage limits

- [ ] Define the commercial model and initial plans without coupling paid features to staff role names.
- [ ] Store organization subscription/entitlement state separately from membership permissions; an action must pass both authorization and applicable plan/usage checks.
- [ ] Choose initial usage dimensions such as active vacancies, team seats, storage and advanced reporting/exports. Do not include employer email-sending quotas for a feature intentionally excluded from scope.
- [ ] Enforce capacity atomically across API instances and concurrent requests, with clear limits/current usage rather than frontend-only checks.
- [ ] Select a suitable payment provider after confirming currencies, local payment methods, recurring-payment support and commercial requirements.
- [ ] Implement authenticated/signed, idempotent payment-event handling and reconciliation for upgrades, renewals, failed payments, cancellation and disputes.
- [ ] Define downgrade/grace-period/read-only behaviour that preserves recruitment records and access to appropriate historical data; do not silently delete applications when a subscription ends.
- [ ] Keep commercial entitlements from expanding an organization's data-access boundary or granting platform administration.

Acceptance: subscription retries and concurrent usage cannot grant duplicate capacity, and a paid plan never bypasses company-data isolation.

### 6. Upgrade operational reliability and shared infrastructure

- [ ] Retain the existing Next.js/Express/MongoDB stack initially and design clear module/service boundaries; assess shared collections versus stronger database isolation against actual risk, contracts and tenant scale.
- [ ] Add organization-aware indexes/compound uniqueness rules and centralized data-access enforcement. A tenant field or naming prefix alone is not a security boundary.
- [ ] Review hosting/runtime capacity, deployment control and independently managed background workers. Upgrade hosting where measurable reliability/worker requirements justify it rather than assuming every company needs a server.
- [ ] Replace the shared cPanel SMTP bottleneck for MCC/platform-owned transactional work with an appropriately provisioned delivery service; retain essential-message priority, safe budgets, retries and monitoring.
- [ ] Add organization-aware job context, fair scheduling/resource limits and monitoring so one employer's exports/uploads/queries cannot exhaust the shared service.
- [ ] Review private CV storage and a provider abstraction; assess private object storage and authorized short-lived downloads while preserving historical application references.
- [ ] Establish isolated staging/production configuration, CI/release checks, deployment/version visibility and controlled migrations/index reconciliation.
- [ ] Configure monitored backups, tested restores and documented recovery objectives/runbooks; account for both platform-wide recovery and company offboarding/export needs.
- [ ] Add redacted organization-aware logs, error/latency/queue alerts, usage/cost visibility and audited support procedures, building on the separate monitoring/Operations backlog item.
- [ ] Require tenant-boundary regression tests covering APIs, files, workers, notifications, caches, exports, membership revocation and company suspension before external access.

Acceptance: production capacity, delivery, incident detection and recovery are demonstrated for the pilot load, not assumed from a successful build or an available health endpoint.

### 7. Add employer onboarding and platform safeguards

- [ ] Begin with manually approved pilot employers rather than immediately opening unrestricted self-service publishing.
- [ ] Define company identity/verification requirements, responsible account ownership and safe team-invitation/account-recovery processes.
- [ ] Build platform tools to approve, reject, suspend and offboard companies, with clear effects on public listings, memberships, queued work and retained records.
- [ ] Define vacancy moderation, reporting/takedown, phishing/fraud checks and publishing rate limits appropriate to external advertisers.
- [ ] Present clear public hiring-company and recruitment-manager identity; define any verified-company badge rules before displaying them.
- [ ] Establish support channels, customer terms, privacy/data-processing responsibilities and incident/escalation procedures before charging employers.
- [ ] Assess stronger authentication/step-up requirements for platform administrators and company owners alongside the existing staff security/MFA backlog.
- [ ] Validate the full onboarding-to-publishing-to-applicant-review-to-offboarding journey with pilot companies before a broader commercial launch.

Acceptance: platform operators can verify and stop an abusive employer without exposing another company's data or removing shared candidate accounts.

### Sequencing and decisions to settle

- Foundation first: ownership classification, organizations/memberships, MCC migration, centralized authorization and isolation tests (workstreams 1–3, with supporting work from 6).
- Private pilot next: reuse the dashboard and controlled employer onboarding (4 and 7).
- Paid launch after operational readiness: subscriptions/entitlements plus demonstrated support, delivery and recovery (5–7).
- Start with the confirmed platform oversight model: Super-admin plus a dedicated MCC Organization Manager role. Acting as a recruiter inside another organization's workspace is a separate, undecided capability and must not be inferred from oversight access or the hiring-company display field.
- Keep applicant-only employer discovery as the proposed initial boundary; revisit a cross-company talent pool only through the separately consented product workstream.
- Custom pipelines, interviews, evaluation forms, integrations and other premium workflow additions remain later product decisions, not prerequisites automatically added to this expansion.
