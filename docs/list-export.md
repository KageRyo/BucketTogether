# Exporting a list

Anyone with access to a list, including viewers, can download it as JSON or CSV. A pending invite gives no access, and neither does being a platform admin. Sign-in and access are checked on every download. The export holds the whole list whatever the page is filtered to. There is no import.

`GET /api/lists/{id}/export?format=json` is the default; use `format=csv` for CSV. The response is a UTF-8 attachment named `bucket-list-{list ID}-{UTC date}.{format}` and is never cached.

- Each person can export 10 times a minute. After that the API returns HTTP 429.
- One file can be at most **4 MiB**, including its encoding and BOM. A larger list returns HTTP 400 and is never cut short. The limit stays below [Vercel's 4.5 MB response limit](https://vercel.com/docs/functions/limitations).

## JSON, schemaVersion 1

The top level has `schemaVersion`, `exportedAt` (UTC, ISO format), `list`, `categories` and `items`:

- `list`: `id`, `title`, `description`, `coverImage`, `createdAt`, `updatedAt`.
- `categories[]`: `id`, `name`, `color`, `order`, `createdAt`.
- `items[]`: `id`, `categoryId`, `title`, `description`, `isCompleted`, `completedAt`, `dueDate`, `priority`, `order`, `createdAt`, `updatedAt`.

IDs are the ones used in the database, so goals still point to their categories. `categoryId: null` means no category. Empty optional fields stay `null`. Due dates are `YYYY-MM-DD`, and priority is `low`, `medium`, `high` or `null`.

The export leaves out internal versions, the account IDs of owners, authors and people who finished a goal, the member list, e-mail addresses, sign-in data, sessions and invites. Text that people typed into a title or description is kept as it is.

## CSV, schema v1

There is one row for each goal, with these columns:

```text
id,category_id,category,title,description,is_completed,completed_at,due_date,priority,order,created_at,updated_at
```

Missing values are empty, and `is_completed` is `true` or `false`. An empty list has only the header. CSV leaves out the list's own details and categories without goals, so choose JSON for a full copy.

The file has a UTF-8 BOM and CRLF line endings. Every cell is in double quotes, with quotes inside a cell doubled. If a cell starts with `=`, `+`, `-` or `@`, even after spaces or control characters, a single quote is added in front so that a spreadsheet does not run it as a formula. Some programs show that quote. JSON keeps the original text.
