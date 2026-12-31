# BucketTogether

[繁體中文](README.zh-TW.md)

BucketTogether is a shared list for couples, friends and small groups. You write down the things you want to do together, sort them into categories and tick them off. The interface is in Traditional Chinese.

![A list in BucketTogether: 40% complete at the top right, then a form for new goals, filters, and goals with a category, priority and due date](docs/images/list-overview.png)

![Creating a list: with the travel template chosen, the page previews the 3 categories and 9 goals it will add](docs/images/list-templates.png)

The site is live at <https://bucket.kageryo.coderyo.com>. For now only accounts from Our Little World can sign in. The LINE, Discord and Google sign-ins are built and open once their credentials are set.

## What it does

- Create, edit and delete lists. Start from an empty list or from a template for couples, travel, food or yearly goals, with a preview before you create it.
- Give each goal a category, priority and due date. [Filter and sort](docs/item-views.md) by status, category, due date, priority or last update.
- Invite people with a link that works once, expires after seven days and can be revoked. Members are owners, editors or viewers.
- Edit at the same time. Lists refresh every 15 seconds, and a conflict keeps your unsaved draft.
- Hand a list over to another member, or [export it](docs/list-export.md) as JSON or CSV.
- Link several sign-in methods to one account yourself. Accounts with the same e-mail address are never merged automatically.
- Delete your account and the lists you own. What you wrote in other people's lists stays, without your name.
- People from Our Little World open the site already signed in, and both members of a room share one list.

All lists are private. A platform admin who has not joined a list cannot see it.

## Quick start

Use Node.js 22. The minimum is 20.19.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000> and sign in with one of the local accounts:

| For | Email | Password | Platform role |
| --- | --- | --- | --- |
| Admin | `admin@bucket.local` | `Admin123!` | `admin` |
| List owner | `alex@bucket.local` | `Tester123!` | `user` |
| Testing invites | `jamie@bucket.local` | `Tester123!` | `user` |

These accounts exist only in local development. Data is saved in `.data/bucket-together.json`. To start over, stop the server and delete that file.

## Checks

```bash
npm run check
```

This runs the linter, type check, tests and build. The PostgreSQL tests are skipped unless you set `TEST_DATABASE_URL`; see [local development](docs/local-development.md).

## Documentation

- [Product direction and wording](PRODUCT.md)
- [Design system](DESIGN.md)
- [Architecture and permissions](docs/architecture.md)
- [Local development](docs/local-development.md)
- [Deployment, backup and restore](docs/deployment.md)
- [Security policy](SECURITY.md)
- [Contributing](CONTRIBUTING.md)

## License

[MIT](LICENSE)
