# Local development

Follow the quick start in the [README](../README.md). Local mode needs no outside credentials.

Data is saved in `.data/bucket-together.json`. A file from schema version 1 is upgraded to version 2 automatically, and LINE accounts are never merged because their e-mail addresses match. Only one process can use the file at a time. Production always refuses local storage.

## PostgreSQL tests

These tests need Docker. On WSL, use Docker Desktop's WSL integration. Do not reuse an existing database volume.

```bash
docker run --detach --name bucket-together-test-db \
  --publish 127.0.0.1:55439:5432 \
  --env POSTGRES_PASSWORD=bucket_test \
  --env POSTGRES_DB=bucket_test postgres:17-alpine
TEST_DATABASE_URL=postgres://postgres:bucket_test@127.0.0.1:55439/bucket_test npm test
```

The tests delete the application data in that database, so they only accept a name that ends in `_test`. Without `TEST_DATABASE_URL` they are reported as skipped. CI always runs them with its own PostgreSQL.

A test database made before a new migration does not pick it up. Remove the container and create it again. Remove only this container, and do not use a global prune.

To run the site on PostgreSQL, create an empty `bucket_dev` database. Set `DATA_BACKEND=supabase`, `DATABASE_URL` and `DATABASE_SSL=disable` in `.env.local`, then run `npm run db:migrate`. That database has no test accounts, so you need a sign-in method that is set up.

## Trying the Our Little World sign-in

Run both sites on `localhost` with different ports. Here, set `LITTLE_WORLD_URL` to the other site's local address, and set the two `LITTLE_WORLD_SUPABASE_*` variables. There, set `VITE_LISTS_URL` to this site's address. Use `localhost` for both, because `127.0.0.1` counts as a different site and the cookie would be dropped.

## Calling the API

- PATCH on a list or goal needs an integer `expectedVersion`. An outdated version returns HTTP 409 and changes nothing.
- Invite links look like `/join#TOKEN`. The token never goes into the path or query. After signing in, the page posts to `/api/join/preview` to show the list name and role, and to `/api/join` once the person accepts. Until then the token stays in the tab's sessionStorage.
- Every write needs an `Origin` header that matches `NEXTAUTH_URL`, plus the session cookie. This includes requests from curl.
- `/api/world` is the exception: it expects the origin in `LITTLE_WORLD_URL` and a bearer token.
