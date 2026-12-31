# Deployment

The live site is <https://bucket.kageryo.coderyo.com>. It runs on Vercel in Singapore, next to its Supabase database. Merging to `main` deploys it. Migrations do not run by themselves, so apply a new migration before you merge the code that needs it.

The steps below set up a new copy from the beginning.

## 1. Database

Create a Supabase project for this app and check its price, connection limit and backups first. The free plan has no automatic backups. Use separate projects for testing and production.

Set `DATABASE_URL` to the transaction pooler address, which supports IPv4 and normally uses port 6543. Its user name contains the project reference. URL-encode special characters in the password, and remove any query string that Supabase adds.

Supabase signs its certificates with its own authority. Download the CA certificate from the database settings and put its content in `DATABASE_CA`. Never turn certificate checks off.

The migration user must be able to create tables and enable RLS. The server connection can bypass RLS, so it must never reach a browser.

```bash
npm ci
# Set DATABASE_URL and DATABASE_CA in .env.local or your shell
npm run db:migrate
```

Migrations run in one transaction with an advisory lock and record a checksum. Running the command again skips what is already applied. Never edit an applied migration.

`supabase/schema.sql` loads the same files with `psql` into an empty development database. It records no checksums, so do not use it in production. An early version of that file was a different draft; if you applied that one by hand, export your data and plan a conversion first. Local JSON data is never imported into PostgreSQL.

## 2. Sign-in methods

Set up at least one method, and fill in all of its variables. `npm run config:check` reports a method that is only half filled in.

### LINE, Discord and Google

Create an application on each platform, with separate ones for testing and production, and register the callback address:

```text
https://YOUR_DOMAIN/api/auth/callback/line
https://YOUR_DOMAIN/api/auth/callback/discord
https://YOUR_DOMAIN/api/auth/callback/google
```

LINE is asked for OpenID and the profile, Discord for identity and e-mail, and Google for OpenID, profile and e-mail. The app works without an e-mail address. LINE needs [separate approval](https://developers.line.biz/en/docs/line-login/integrate-line-login/#requesting-permission-to-access-the-users-email-address) before it shares one. Check that each application is published and its consent screen is complete. Do not use production credentials on preview addresses.

### Our Little World

| Variable | Value |
| --- | --- |
| `LITTLE_WORLD_URL` | Address of the site that may hand over its members |
| `LITTLE_WORLD_SUPABASE_URL` | That site's Supabase address |
| `LITTLE_WORLD_SUPABASE_KEY` | Its publishable key, never its secret key |

Both sites must be under the same registered domain, or the browser will not keep the session cookie. On the other site, set `VITE_LISTS_URL` to this site's address. [Architecture](architecture.md#our-little-world) explains the handover.

## 3. Vercel

Connect the repository and use Node.js 22. Choose a function region close to the database. Add these variables to the production environment as well:

- `DATA_BACKEND=supabase`, `DATABASE_URL` and `DATABASE_CA`.
- `NEXTAUTH_URL=https://YOUR_DOMAIN` and `NEXTAUTH_SECRET`, a random secret of at least 32 characters. Changing the secret signs everyone out.
- `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_DATA_REGION` and `NEXT_PUBLIC_BACKUP_RETENTION_DAYS`. They are shown on the privacy page and read at build time, so they must be true.

Production refuses to start with missing credentials, plain HTTP, a weak secret, local storage or TLS turned off. Password sign-in does not exist there.

Rate limits trust `x-real-ip`, which Vercel overwrites. Behind another proxy, set up a trusted source for the address first. Until then all sign-ins share one limit.

To make someone a platform admin, change their role in the database after they have signed in. The role gives no access to anybody's list.

## 4. Before you open it

1. Run `npm run check` and confirm that CI passes, including the PostgreSQL tests.
2. For each method you turned on, sign in for the first time and again, cancel once, and return to an invite page. With more than one method, also test linking and a linking conflict.
3. With two accounts, go through creating a list, inviting, accepting, editing, finishing a goal, viewer limits, revoking an invite and deleting an account. Old sessions must stop working.
4. Check `/api/health`, a phone, the error logs and a restored backup. Invite a few people before you announce it.

Do not connect preview deployments to the production database.

## 5. Backup

`scripts/backup.sh` dumps the `public` schema to a folder and deletes dumps older than `KEEP_DAYS`. Keep that number equal to `NEXT_PUBLIC_BACKUP_RETENTION_DAYS`, because the privacy page promises it.

The live site is backed up to private storage every day at about 13:30 by a systemd user timer. The script is installed there as `~/.local/bin/bucket-backup`; after changing it, copy it again.

Its settings are in `~/.config/bucket-together/`, all with permission 600:

- `backup.env` sets `BACKUP_ROOT` (must already exist, so an unmounted drive stops the backup), `BACKUP_DIR`, `KEEP_DAYS`, `PG_BIN`, `PGHOST`, `PGPORT`, `PGUSER` and `PGDATABASE`.
- `pgpass` has the password in [pgpass format](https://www.postgresql.org/docs/current/libpq-pgpass.html).
- `supabase-ca.crt` is the CA certificate from step 1.

Use the session pooler on port 5432, because `pg_dump` does not work through the transaction pooler. `pg_dump` must be at least as new as the server. The dumps are not encrypted. Encrypt them if anyone else can open the folder, and never commit a dump or password.

After a successful backup, the systemd unit records the time in the repository variable `BACKUP_BUCKET_AT`:

```ini
ExecStartPost=/bin/sh -c 'gh variable set BACKUP_BUCKET_AT -R KageRyo/BucketTogether -b "$$(date +%%s)"'
```

### Restore

Restore only into a new, empty database. It already has a `public` schema, so leave that line out:

```bash
pg_restore --list bucket-YYYY-MM-DD.dump | grep -v ' SCHEMA - public ' > contents.txt
pg_restore --no-owner --no-acl --exit-on-error -L contents.txt \
  -d "$NEW_DATABASE_URL" bucket-YYYY-MM-DD.dump
```

Practise after every large schema change: create a list with two members, back up, restore, compare the row counts, and check permissions, invites and conflicts.

Keep a private record of accounts deleted within the retention period. After restoring an older backup, delete those accounts again before you reopen the site.

## 6. Maintenance

`.github/workflows/watch.yml` runs every day at about 15:17 in Taiwan. It fails when a backup of this site or of Our Little World is more than 20 hours old, or when either site does not answer. GitHub then sends an e-mail to the person who last changed the schedule, if their notification settings allow it. Because the check runs at GitHub, it also notices when the backup computer is off.

To test the alert, run the workflow by hand with `max_age_hours` set to 0. GitHub turns off scheduled workflows after 60 days without activity in the repository; turn it on again in the Actions tab.

Expired rate limits and invites are removed by the app itself. In the Vercel logs, look for `request_error`, `api_error` and `auth_error`.

If a deployment fails, go back to the last good one in Vercel. Fix a bad migration with a new one; do not drop tables to undo it.
