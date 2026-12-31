# Contributing

1. Create a branch from the latest `main`.
2. Keep the change to one purpose, and update its tests and documentation with it.
3. Run `npm run check` and `git diff --check`. Fix any failure before you push.
4. Open a pull request to `main`. Merging it deploys the live site, so apply a new migration first; see [deployment](docs/deployment.md).

`npm run check` runs `lint`, `type-check`, `test` and `build`. CI runs it again with PostgreSQL.

## Commit messages

Follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(optional-scope): <description>
```

| Type | For |
| --- | --- |
| `feat` | A new feature |
| `fix` | A bug fix |
| `refactor` | A change that does not affect behaviour |
| `test` | New or changed tests |
| `docs` | Documentation |
| `chore` | Tools and maintenance |

```text
feat(auth): add local credential login
fix(items): enforce viewer write restriction
test(invites): cover accept and reject flows
docs: describe LINE production setup
```

Mark a breaking change with `!` or a `BREAKING CHANGE:` footer.

## Language

Write documentation in simple English. The interface is in Traditional Chinese; [PRODUCT.md](PRODUCT.md) lists the words to use.
