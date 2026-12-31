# Architecture and permissions

```text
Browser → Next.js pages / Route Handlers → NextAuth JWT → DataRepository
                                                        ├─ local JSON (development)
                                                        └─ Supabase PostgreSQL (production)
```

## Authentication

LINE, Discord and Google use NextAuth OAuth state/PKCE checks and one application-user namespace. `oauth_identities(provider, provider_account_id)` uniquely identifies the external identity; `(user_id, provider)` permits one identity from each platform per account. Email is optional and non-unique and never links accounts automatically.

Explicit linking starts with a same-origin, authenticated POST. An encrypted five-minute HttpOnly cookie binds the intent to the current user, session ID, provider and the OAuth authorization state's value. The callback checks all four before linking. Conflicting identities fail; there is no account-merging endpoint. No OAuth access/refresh tokens are persisted. Credentials and seed data are development-only.

### Our Little World

Members of [Our Little World](https://world.kageryo.coderyo.com) sign in there and are handed over. The browser sends its Supabase access token to `/api/world/session`. The server asks that site's Supabase two things: who the token belongs to, and which room (`world`) they are in. It then sets the normal NextAuth session cookie. Nothing in the request body is used to decide identity, and the token is not stored.

The identity is saved as provider `world`. It cannot be linked to an existing account from the settings page. `world_lists(world_id, list_id)` maps each room to one list. The first member to arrive creates the list and owns it, and the other joins as an editor. An advisory lock keeps two first visits from creating two lists. If the list is deleted, the next visit creates a new one.

`/api/world` lets that site read the list, add a goal and change whether it is finished. Only the origin in `LITTLE_WORLD_URL` is accepted; every other origin gets HTTP 403.

Every JWT callback re-reads the application account. Deleted users lose authorization immediately on the next request, including requests made with previously issued JWTs; platform roles are refreshed too. Repository authorization uses database state, not client-submitted role fields.

## Data and transactions

`DATA_BACKEND=supabase` uses the server-only `DATABASE_URL` and `postgres` driver, with verified TLS, a small connection pool and prepared statements disabled for Supabase's transaction pooler. This app's own database needs no Supabase Auth, anon keys, service-role API keys, browser database clients or browser table grants. All application tables enable RLS with no browser policies. The privileged server database connection is the trust boundary: keep it out of client bundles and logs.

List mutations lock the list row before checking/editing related data. Creation of a list, owner membership, initial categories and initial items is one transaction. Reads of list details use a repeatable snapshot. Provider-identity advisory locks serialize concurrent first sign-ins. Invite acceptance locks the list then the invitation and consumes the token in the membership transaction.

`version` on lists covers list settings; item changes update list `updated_at` without incrementing its settings version. Item versions cover item editing/completion and category removal. PATCH requires `expectedVersion`; stale writes return HTTP 409 without changes. The UI retains drafts and asks users to compare the current data before adopting the new baseline.

Share tokens are random 256-bit values and only SHA-256 hashes are stored. Tokens arrive in URL fragments, then live only in tab sessionStorage during login. Invite previews disclose title/role/expiry to authenticated token holders. Acceptance is explicit, single-use and allowed for seven days. Existing accepted members retain their role. The owner can revoke and list token-free invite metadata.

## Starter templates

Templates are static data in `src/lib/lists/templates.ts`, used by both the preview and the server. `POST /api/lists` accepts an optional `templateId` and looks up the categories and items itself; an unknown ID returns HTTP 400. Client-sent `items` are always ignored, and client-sent `categories` are used only without a `templateId`. Template items go through the same validation as items added by hand and are ordinary items afterwards. To add a template, add an entry to `LIST_TEMPLATES`; the repository contract tests create every entry on both storage backends.

## Roles and deletion

- `admin`: a platform account role, provisioned manually by the operator. It grants no access to any list. An admin who has not joined a list cannot find, open, edit or delete it, and an admin who joins one gets only the invited role.
- `owner`: list settings, deletion, categories, members and invitations.
- `editor`: list read and item changes.
- `viewer`: list read only.

List content is stored in PostgreSQL without end-to-end encryption, so an operator who holds database or backup credentials can technically read it. Operators do not look at list content in normal operation, only when a specific task requires it, and then only as much as that task needs. The privacy page tells users the same thing; keep both in step.

All lists are private. Pending memberships confer no access. Legacy public flags are ignored/migrated to false. Member responses omit email and password/identity secrets. Account deletion cascades owned lists, memberships and identities, and nulls author/completer references on other lists.

## Abuse controls and observability

Mutation routes require a valid session, matching canonical Origin and a bounded JSON body (64 KiB). Auth starts/callbacks are rate limited to 30/minute/IP on Vercel; `/api/world` allows 120/minute/IP; user buckets allow 60 writes/minute, 10 invite actions/minute and 5 account actions/minute. Production buckets use PostgreSQL atomic upsert across instances. Local mode's in-process limiter is for development only. Unknown/self-hosted proxy environments use a shared auth bucket until a trusted IP source is configured.

`/api/health` checks database/schema connectivity and returns 503 on failure. Application error logs contain event type, route template/digest or error kind, not request bodies or OAuth tokens. Hosting access logs need their own retention and access policy. About one rate-limited request in a hundred also deletes rate limits that expired over a day ago and invites that expired over 30 days ago.

## Ownership transfer

Only the current owner can POST `/api/lists/:id/ownership` with `newOwnerId` and the current list `expectedVersion`. The recipient must be another accepted member of that list, including viewers. The previous owner becomes an editor. Ownership, both membership roles, the settings version and timestamp change in one transaction; competing list mutations serialize on the same list lock. Platform administration does not grant transfer authority. Deleting the former owner's account preserves transferred lists; lists still owned by that account retain the existing cascade-deletion behavior. The UI requires a recipient/consequence confirmation before submitting.
