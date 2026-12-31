# Product direction

Read this before you add a feature or change text. It covers who BucketTogether is for, what it does and what it leaves out. For visual rules see [DESIGN.md](DESIGN.md), and for the technical side see [architecture and permissions](docs/architecture.md).

## Who it is for

Couples, friends and small groups who want to list things to do together and finish them one by one. A list may hold travel plans or private wishes, so privacy comes first.

## What it solves

- Shared plans sit in one list, sorted by category, priority and due date.
- Everyone sees the current progress and can add ideas.
- Two people can edit at once without overwriting each other.

## Principles

1. Every list is private. Only the owner and people who accepted an invite can see it, and platform admins are no exception.
2. Describe storage as it is. Lists are in a database without end-to-end encryption, so an operator could technically read them. We do so only when a task requires it. Never write "only you can see this" or "fully encrypted".
3. Joining needs consent. An invite link works once, expires after seven days and can be revoked. People see the list name and their role before they accept. The one exception is a pair from Our Little World: they already agreed to share a room there, so they share a list here.
4. Never merge accounts for people. Only the person can link LINE, Discord and Google, in the settings. A matching e-mail address changes nothing.
5. Keep unfinished writing. After a conflict the draft stays, and the person compares both versions before deciding.
6. Leaving is clean. Deleting an account deletes the lists it owns. What the person wrote in other lists stays, without their name.

## Roles

| Shown as | In code | Can do |
| --- | --- | --- |
| 擁有者 | `owner` | Manage settings, categories, members and invites; hand over or delete the list |
| 可編輯 | `editor` | Read the list; add and change goals |
| 僅查看 | `viewer` | Read the list |

`admin` is a role on the platform. It gives no access to any list.

## Wording

The interface uses Traditional Chinese as written in Taiwan. Address the person as 「你」 and keep sentences short.

| Use | Avoid |
| --- | --- |
| 目標 | 項目, item |
| 高、中、低 | high, medium, low |
| 擁有者、可編輯、僅查看 | owner, editor, viewer |

Before an action that deletes something or affects other people, say what will happen, for example 「轉移後你將無法再管理成員」.

## Not planned

- Public lists.
- Merging accounts by e-mail address.
- Password sign-in on the live site.
- An admin page for reading or changing other people's lists.

To change one of these, update this file and the [privacy policy](src/app/privacy/page.tsx) before you write code.

## Known gaps

- The list page still shows `owner`, `editor` and `viewer`, and `high`, `medium` and `low`.
- Goals are sometimes called 「項目」. New text always uses 「目標」.
