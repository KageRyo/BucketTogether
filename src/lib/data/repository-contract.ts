import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LIST_TEMPLATES, templateCategories } from '../lists/templates'
import type { DataRepository } from './repository'

// This suite is also invoked by the PostgreSQL integration tests.
export function repositoryContract(
  name: string,
  setup: () => Promise<{
    repository: DataRepository
    cleanup: () => Promise<void>
    grantAdmin: (userId: string) => Promise<void>
  }>,
) {
  describe(name, () => {
    let repository: DataRepository
    let cleanup: () => Promise<void>
    let grantAdmin: (userId: string) => Promise<void>
    let owner: string
    let friend: string
    beforeEach(async () => {
      ;({ repository, cleanup, grantAdmin } = await setup())
      owner = (
        await repository.resolveOAuthUser({
          provider: 'google',
          providerAccountId: 'owner',
          displayName: 'Owner',
          email: 'same@example.com',
        })
      ).id
      friend = (
        await repository.resolveOAuthUser({
          provider: 'discord',
          providerAccountId: 'friend',
          displayName: 'Friend',
          email: 'same@example.com',
        })
      ).id
    })
    afterEach(async () => {
      await cleanup?.()
    })

    it('does not merge equal emails and recognizes the provider identity on later sign-in', async () => {
      expect(owner).not.toBe(friend)
      expect(
        (
          await repository.resolveOAuthUser({
            provider: 'google',
            providerAccountId: 'owner',
            displayName: 'Updated',
          })
        ).id,
      ).toBe(owner)
      expect((await repository.getUserById(owner))?.displayName).toBe('Updated')
    })
    it('gives a pair one shared list, even when both open it at once', async () => {
      const world = '30000000-0000-4000-8000-000000000001'
      const [mine, theirs] = await Promise.all([
        repository.openWorldList(owner, world),
        repository.openWorldList(friend, world),
      ])
      expect(theirs).toBe(mine)
      expect(await repository.openWorldList(friend, world)).toBe(mine)
      const item = await repository.createItem(friend, mine, { title: '一起看海' })
      const list = await repository.getList(owner, mine)
      expect(list.items.map((i) => i.id)).toEqual([item.id])
      expect(list.members).toHaveLength(2)
      const stranger = (
        await repository.resolveOAuthUser({
          provider: 'world',
          providerAccountId: 'stranger',
          displayName: 'Stranger',
        })
      ).id
      const other = await repository.openWorldList(stranger, world.replace(/1$/, '2'))
      expect(other).not.toBe(mine)
      await expect(repository.getList(stranger, mine)).rejects.toThrow()
    })
    it('makes a new shared list after the old one is deleted', async () => {
      const world = '30000000-0000-4000-8000-000000000003'
      const first = await repository.openWorldList(owner, world)
      await repository.deleteList(owner, first)
      const second = await repository.openWorldList(friend, world)
      expect(second).not.toBe(first)
      expect((await repository.getList(friend, second)).currentUserRole).toBe('owner')
    })
    it('links only explicitly and refuses an identity owned by another account', async () => {
      await repository.resolveOAuthUser(
        { provider: 'line', providerAccountId: 'linked', displayName: 'LINE' },
        owner,
      )
      expect(
        (
          await repository.resolveOAuthUser({
            provider: 'line',
            providerAccountId: 'linked',
            displayName: 'LINE',
          })
        ).id,
      ).toBe(owner)
      await expect(
        repository.resolveOAuthUser(
          { provider: 'discord', providerAccountId: 'friend', displayName: 'Friend' },
          owner,
        ),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
      expect(await repository.listIdentities(owner)).toHaveLength(2)
    })
    it('gives a platform admin no access to lists they have not joined', async () => {
      const list = await repository.createList(owner, { title: 'Private' })
      const item = await repository.createItem(owner, list.id, { title: 'Secret goal' })
      const invite = await repository.createInviteLink(owner, list.id, 'viewer')
      await grantAdmin(friend)
      expect((await repository.getUserById(friend))?.role).toBe('admin')

      const forbidden = { code: 'FORBIDDEN' }
      expect(await repository.listLists(friend)).toEqual([])
      await expect(repository.getList(friend, list.id)).rejects.toMatchObject(forbidden)
      await expect(repository.listItems(friend, list.id)).rejects.toMatchObject(forbidden)
      await expect(repository.listMembers(friend, list.id)).rejects.toMatchObject(forbidden)
      await expect(
        repository.updateList(friend, list.id, { title: 'Changed', expectedVersion: 1 }),
      ).rejects.toMatchObject(forbidden)
      await expect(repository.deleteItem(friend, list.id, item.id)).rejects.toMatchObject(forbidden)
      await expect(repository.deleteList(friend, list.id)).rejects.toMatchObject(forbidden)

      // Joining gives an admin the invited role and nothing more.
      await repository.acceptInviteLink(friend, invite.token)
      expect(await repository.getList(friend, list.id)).toMatchObject({
        currentUserRole: 'viewer',
        canManage: false,
        canEditItems: false,
      })
      await expect(repository.deleteList(friend, list.id)).rejects.toMatchObject(forbidden)
    })
    it('keeps lists private and enforces viewer and editor boundaries', async () => {
      const list = await repository.createList(owner, { title: 'Private' })
      await expect(repository.getList(friend, list.id)).rejects.toMatchObject({ code: 'FORBIDDEN' })
      const invite = await repository.createInviteLink(owner, list.id, 'viewer')
      await repository.acceptInviteLink(friend, invite.token)
      await expect(
        repository.createItem(friend, list.id, { title: 'Denied' }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' })
      await expect(repository.createInviteLink(friend, list.id, 'editor')).rejects.toMatchObject({
        code: 'FORBIDDEN',
      })
    })
    it('accepts a single-use invitation exactly once even concurrently', async () => {
      const list = await repository.createList(owner, { title: 'Shared' })
      const invite = await repository.createInviteLink(owner, list.id, 'editor')
      expect(await repository.getInvitePreview(friend, invite.token)).toMatchObject({
        title: 'Shared',
        role: 'editor',
      })
      await expect(repository.getList(friend, list.id)).rejects.toMatchObject({ code: 'FORBIDDEN' })
      const results = await Promise.allSettled([
        repository.acceptInviteLink(friend, invite.token),
        repository.acceptInviteLink(friend, invite.token),
      ])
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
      expect((await repository.getList(friend, list.id)).canEditItems).toBe(true)
      expect(await repository.listMembers(owner, list.id)).toHaveLength(2)
    })
    it('keeps an existing member role and rejects revoked links', async () => {
      const list = await repository.createList(owner, { title: 'Shared' })
      await repository.acceptInviteLink(
        friend,
        (await repository.createInviteLink(owner, list.id, 'viewer')).token,
      )
      await repository.acceptInviteLink(
        friend,
        (await repository.createInviteLink(owner, list.id, 'editor')).token,
      )
      expect((await repository.getList(friend, list.id)).currentUserRole).toBe('viewer')
      const revoked = await repository.createInviteLink(owner, list.id, 'editor')
      await repository.revokeInviteLink(owner, list.id, revoked.id)
      await expect(repository.acceptInviteLink(friend, revoked.token)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      })
      expect(JSON.stringify(await repository.listInviteLinks(owner, list.id))).not.toContain(
        revoked.token,
      )
    })
    it('detects stale updates and commits only one concurrent version', async () => {
      const list = await repository.createList(owner, { title: 'Versioned' })
      const item = await repository.createItem(owner, list.id, { title: 'Original' })
      const results = await Promise.allSettled([
        repository.updateItem(owner, list.id, item.id, {
          title: 'First',
          expectedVersion: item.version,
        }),
        repository.updateItem(owner, list.id, item.id, {
          title: 'Second',
          expectedVersion: item.version,
        }),
      ])
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
      expect(results.find((r) => r.status === 'rejected')).toMatchObject({
        reason: { code: 'CONFLICT' },
      })
      await repository.updateList(owner, list.id, {
        title: 'Updated',
        expectedVersion: list.version,
      })
      await expect(
        repository.updateList(owner, list.id, { title: 'Stale', expectedVersion: list.version }),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
    })
    it('rejects categories and items belonging to another list', async () => {
      const a = await repository.createList(owner, { title: 'A', categories: [{ name: 'A' }] })
      const b = await repository.createList(owner, { title: 'B' })
      await expect(
        repository.createItem(owner, b.id, { title: 'Bad', categoryId: a.categories[0].id }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
      const item = await repository.createItem(owner, a.id, { title: 'A' })
      await expect(
        repository.updateItem(owner, b.id, item.id, {
          title: 'Bad',
          expectedVersion: item.version,
        }),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' })
      await expect(
        repository.deleteCategory(owner, b.id, a.categories[0].id),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
    it.each(LIST_TEMPLATES.map((template) => template.id))(
      'creates the list, owner membership, categories and items of the %s template',
      async (id) => {
        const template = LIST_TEMPLATES.find((candidate) => candidate.id === id)!
        const list = await repository.createList(owner, {
          title: 'From template',
          categories: templateCategories(id),
        })
        expect(await repository.getList(owner, list.id)).toEqual(list)
        expect(list.members).toMatchObject([{ userId: owner, role: 'owner', status: 'accepted' }])
        expect(
          list.categories.map((category) => ({
            name: category.name,
            color: category.color,
            items: list.items
              .filter((item) => item.categoryId === category.id)
              .map((item) => item.title),
          })),
        ).toEqual(template.categories)
        expect(list.items.map((item) => item.order)).toEqual(list.items.map((_, index) => index))
      },
    )
    it('lets editors change and delete goals that came from a template', async () => {
      const list = await repository.createList(owner, {
        title: 'From template',
        categories: templateCategories('travel'),
      })
      const [first, second] = list.items
      await repository.updateItem(owner, list.id, first.id, {
        title: 'Changed',
        isCompleted: true,
        expectedVersion: first.version,
      })
      await repository.deleteItem(owner, list.id, second.id)
      await repository.deleteCategory(owner, list.id, list.categories[1].id)
      const updated = await repository.getList(owner, list.id)
      expect(updated.items).toHaveLength(list.items.length - 1)
      expect(updated.items[0]).toMatchObject({ title: 'Changed', isCompleted: true })
      expect(updated.items.filter((item) => item.categoryId === null)).toHaveLength(
        list.items.filter((item) => item.categoryId === list.categories[1].id).length,
      )
    })
    it('validates initial items and leaves nothing behind when the last one is invalid', async () => {
      for (const item of [
        { title: 'x'.repeat(501) },
        { title: ' ' },
        { title: 'Bad date', dueDate: '2026-02-31' },
        { title: 'Bad priority', priority: 'urgent' as 'high' },
      ])
        await expect(
          repository.createList(owner, {
            title: 'Partial',
            categories: [
              { name: 'Valid', items: [{ title: 'Valid' }] },
              { name: 'Last', items: [{ title: 'Valid' }, item] },
            ],
          }),
        ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
      expect(await repository.listLists(owner)).toEqual([])
    })
    it('deletes owned data and anonymizes contributions to other lists', async () => {
      const owned = await repository.createList(owner, { title: 'Owned' })
      const shared = await repository.createList(friend, { title: 'Friend list' })
      await repository.acceptInviteLink(
        owner,
        (await repository.createInviteLink(friend, shared.id, 'editor')).token,
      )
      const item = await repository.createItem(owner, shared.id, { title: 'Keep contribution' })
      await repository.updateItem(owner, shared.id, item.id, {
        isCompleted: true,
        expectedVersion: item.version,
      })
      await repository.deleteAccount(owner)
      expect(await repository.getUserById(owner)).toBeNull()
      await expect(repository.getList(friend, owned.id)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      })
      expect((await repository.getList(friend, shared.id)).items[0]).toMatchObject({
        title: 'Keep contribution',
        createdBy: null,
        completedBy: null,
      })
      await expect(repository.listLists(owner)).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
    it('transfers ownership atomically and preserves the shared list after the former owner deletes their account', async () => {
      const list = await repository.createList(owner, {
        title: 'Hand over',
        categories: [{ name: 'Keep category' }],
      })
      const item = await repository.createItem(owner, list.id, { title: 'Keep item' })
      await repository.acceptInviteLink(
        friend,
        (await repository.createInviteLink(owner, list.id, 'viewer')).token,
      )
      const moved = await repository.transferOwnership(owner, list.id, friend, list.version)
      expect(moved).toMatchObject({
        ownerId: friend,
        version: 2,
        currentUserRole: 'editor',
        canManage: false,
        canTransferOwnership: false,
      })
      expect(moved.members.map((m) => ({ userId: m.userId, role: m.role }))).toEqual(
        expect.arrayContaining([
          { userId: owner, role: 'editor' },
          { userId: friend, role: 'owner' },
        ]),
      )
      expect(moved.members.filter((m) => m.role === 'owner')).toHaveLength(1)
      await repository.deleteAccount(owner)
      const preserved = await repository.getList(friend, list.id)
      expect(preserved).toMatchObject({ ownerId: friend, canTransferOwnership: true })
      expect(preserved.categories[0].name).toBe('Keep category')
      expect(preserved.items[0]).toMatchObject({ id: item.id, title: 'Keep item', createdBy: null })
    })
    it('rejects non-owners, self transfers, pending or unrelated recipients and stale settings versions', async () => {
      const list = await repository.createList(owner, { title: 'Restricted transfer' })
      await expect(repository.transferOwnership(owner, list.id, friend, 1)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      })
      await expect(repository.transferOwnership(owner, list.id, owner, 1)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      })
      const pending = await repository.createInviteLink(owner, list.id, 'editor')
      await expect(repository.transferOwnership(friend, list.id, owner, 1)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      })
      await repository.acceptInviteLink(friend, pending.token)
      await expect(repository.transferOwnership(friend, list.id, owner, 1)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      })
      await repository.updateList(owner, list.id, { title: 'New settings', expectedVersion: 1 })
      await expect(repository.transferOwnership(owner, list.id, friend, 1)).rejects.toMatchObject({
        code: 'CONFLICT',
      })
      expect((await repository.getList(owner, list.id)).ownerId).toBe(owner)
    })
    it('serializes competing transfers without producing multiple owners', async () => {
      const third = (
        await repository.resolveOAuthUser({
          provider: 'line',
          providerAccountId: 'third',
          displayName: 'Third',
        })
      ).id
      const list = await repository.createList(owner, { title: 'Concurrent transfer' })
      for (const user of [friend, third])
        await repository.acceptInviteLink(
          user,
          (await repository.createInviteLink(owner, list.id, 'editor')).token,
        )
      const results = await Promise.allSettled([
        repository.transferOwnership(owner, list.id, friend, 1),
        repository.transferOwnership(owner, list.id, third, 1),
      ])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      const details = await repository.getList(owner, list.id)
      expect(details.members.filter((m) => m.role === 'owner').map((m) => m.userId)).toEqual([
        details.ownerId,
      ])
      expect(details.version).toBe(2)
    })
    it('serializes transfer and member removal so the owner always has an accepted membership', async () => {
      const list = await repository.createList(owner, { title: 'Member race' })
      await repository.acceptInviteLink(
        friend,
        (await repository.createInviteLink(owner, list.id, 'editor')).token,
      )
      const member = (await repository.listMembers(owner, list.id)).find(
        (m) => m.userId === friend,
      )!
      await Promise.allSettled([
        repository.transferOwnership(owner, list.id, friend, 1),
        repository.removeMember(owner, list.id, member.id),
      ])
      const details = await repository.getList(owner, list.id)
      expect(details.members.filter((m) => m.role === 'owner')).toEqual([
        expect.objectContaining({ userId: details.ownerId, status: 'accepted' }),
      ])
    })
    it('limits parallel requests against a shared fixed window', async () => {
      const results = await Promise.all(
        Array.from({ length: 5 }, () => repository.consumeRateLimit('contract-limit', 2, 60)),
      )
      expect(results.filter(Boolean)).toHaveLength(2)
    })
    it('validates dates, priorities, roles and colors at the repository boundary', async () => {
      const list = await repository.createList(owner, { title: 'Validation' })
      await expect(
        repository.createItem(owner, list.id, { title: 'Bad date', dueDate: '2026-02-31' }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
      await expect(repository.createCategory(owner, list.id, 'Bad', 'red')).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      })
      await expect(
        repository.createInviteLink(owner, list.id, 'owner' as 'editor'),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    })
  })
}
