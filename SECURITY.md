# Security policy

## Supported version

There is no formal release yet. Only the latest code on `main` gets fixes.

## Reporting a problem

Please do not open a public issue. Use GitHub's [private report form](https://github.com/KageRyo/BucketTogether/security/advisories/new) and include:

- the commit, how you run it (local JSON or PostgreSQL) and any settings that matter
- how to reproduce the problem, and what someone could do with it

Remove credentials, session cookies, invite links and real list content before you send it.

## What counts

- Someone who has not joined a list, including a platform admin, can read or change it.
- A member can do more than their role allows, such as a viewer changing a goal.
- An invite token can be guessed, used twice or leaked.
- Accounts are merged by mistake, or a sign-in method is linked to someone else's account.
- Another website can use `/api/world`, or someone from Our Little World reaches another pair's list.
- An old session still works after the account is deleted.
- The Origin check or rate limits can be bypassed.
- Logs or API responses leak credentials, e-mail addresses or list content.

## What does not

- The public local test accounts. The live site refuses local storage and password sign-in.
- An operator with database or backup credentials can technically read lists. There is no end-to-end encryption, and the privacy policy says so. Do report leaked credentials or access without permission.
- Problems in LINE, Discord, Google, Vercel or Supabase. Report those to the service.

## When you deploy

- Never expose local development mode to the internet. It has public test accounts and a fixed secret.
- Keep `DATABASE_URL` on the server. That connection is not limited by RLS.
- Preview deployments must not use the production database.

See [deployment](docs/deployment.md) for the full steps and [architecture](docs/architecture.md) for how permissions work.
